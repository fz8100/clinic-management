const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadFileToS3, getFileDownloadUrl, deleteFileFromS3 } = require('../config/s3');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const router = express.Router();

// Configure multer for memory storage (images will be uploaded to S3)
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit for profile images
  },
  fileFilter: function (req, file, cb) {
    // Allow only image types
    const allowedTypes = [
      'image/jpeg', 
      'image/jpg', 
      'image/png', 
      'image/gif',
      'image/webp'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Upload staff profile image
router.post('/upload/:userId', authenticate, (req, res, next) => {
  upload.single('profileImage')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const error = new Error('Image size exceeds 5MB limit');
        error.statusCode = 400;
        return next(error);
      }
      const error = new Error('Image upload error: ' + err.message);
      error.statusCode = 400;
      return next(error);
    } else if (err) {
      const error = new Error(err.message);
      error.statusCode = 400;
      return next(error);
    }

    if (!req.file) {
      const error = new Error('No image file provided');
      error.statusCode = 400;
      return next(error);
    }

    try {
      const { userId } = req.params;
      const user = req.user;

      // Verify user exists and current user has access
      const userParams = {
        TableName: 'clinic_users',
        Key: { userId }
      };

      const userResult = await docClient.send(new GetCommand(userParams));
      if (!userResult.Item) {
        const error = new Error('User not found');
        error.statusCode = 404;
        return next(error);
      }

      const targetUser = userResult.Item;

      // Authorization check - users can update their own image, super_admin can update anyone, clinic_admin can update clinic staff
      if (user.userId !== userId) { // Not updating own profile
        if (user.role === 'staff') {
          const error = new Error('Staff members can only update their own profile image');
          error.statusCode = 403;
          return next(error);
        }
        if (user.role === 'clinic_admin' && user.clinicId !== targetUser.clinicId) {
          const error = new Error('Access denied - different clinic');
          error.statusCode = 403;
          return next(error);
        }
      }

      const imageId = uuidv4();
      const now = new Date().toISOString();

      // Generate unique filename for S3
      const fileExtension = req.file.originalname.split('.').pop() || 'jpg';
      const s3FileName = `${imageId}-${Date.now()}.${fileExtension}`;

      // Delete old profile image if exists
      if (targetUser.profileImageS3Key) {
        await deleteFileFromS3(targetUser.profileImageS3Key);
      }

      // Upload new image to S3
      const uploadResult = await uploadFileToS3(
        req.file.buffer,
        s3FileName,
        req.file.mimetype,
        `staff-images/${userId}`,
        { 'user-id': userId }
      );

      if (!uploadResult.success) {
        const error = new Error('Failed to upload image to S3: ' + uploadResult.error);
        error.statusCode = 500;
        return next(error);
      }

      // Verify the file was actually uploaded by checking its existence
      const { checkFileExists } = require('../config/s3');
      const verificationResult = await checkFileExists(uploadResult.key);
      if (!verificationResult.success) {
        const error = new Error('Image upload verification failed - file not found in S3 after upload');
        error.statusCode = 500;
        return next(error);
      }

      // Update user record with new image info
      const updateParams = {
        TableName: 'clinic_users',
        Key: { userId },
        UpdateExpression: 'SET profileImageS3Key = :s3Key, profileImageUrl = :imageUrl, updatedAt = :updatedAt, updatedBy = :updatedBy',
        ExpressionAttributeValues: {
          ':s3Key': uploadResult.key,
          ':imageUrl': uploadResult.url, // Store for quick reference, but use signed URLs for access
          ':updatedAt': now,
          ':updatedBy': user.userId
        },
        ReturnValues: 'ALL_NEW'
      };

      const result = await docClient.send(new UpdateCommand(updateParams));

      res.status(200).json({
        message: 'Profile image uploaded successfully',
        imageId: imageId,
        s3Key: uploadResult.key
      });

    } catch (error) {
      console.error('Upload staff profile image error:', error);
      next(error);
    }
  });
});

// Get staff profile image (signed URL)
router.get('/:userId/image', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = req.user;

    // Get user record
    const userParams = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const userResult = await docClient.send(new GetCommand(userParams));
    if (!userResult.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const targetUser = userResult.Item;

    // Authorization check - users can access their own image, super_admin can access anyone, clinic_admin can access clinic staff
    if (user.userId !== userId) { // Not accessing own profile
      if (user.role === 'staff') {
        const error = new Error('Staff members can only access their own profile image');
        error.statusCode = 403;
        return next(error);
      }
      if (user.role === 'clinic_admin' && user.clinicId !== targetUser.clinicId) {
        const error = new Error('Access denied - different clinic');
        error.statusCode = 403;
        return next(error);
      }
    }

    // Check if user has profile image
    if (!targetUser.profileImageS3Key) {
      const error = new Error('No profile image found');
      error.statusCode = 404;
      return next(error);
    }

    // Get signed URL for image download
    const downloadResult = await getFileDownloadUrl(targetUser.profileImageS3Key, 3600); // 1 hour expiration
    
    if (!downloadResult.success) {
      // If the error is because file doesn't exist, clean up the database record
      if (downloadResult.error && downloadResult.error.includes('File not found')) {
        console.log(`Cleaning up orphaned image record for user ${userId}: ${targetUser.profileImageS3Key}`);
        
        const cleanupParams = {
          TableName: 'clinic_users',
          Key: { userId },
          UpdateExpression: 'REMOVE profileImageS3Key, profileImageUrl SET updatedAt = :updatedAt',
          ExpressionAttributeValues: {
            ':updatedAt': new Date().toISOString()
          }
        };

        try {
          await docClient.send(new UpdateCommand(cleanupParams));
          console.log(`Successfully cleaned up orphaned image record for user ${userId}`);
        } catch (cleanupError) {
          console.error(`Failed to clean up orphaned record for user ${userId}:`, cleanupError);
        }

        // Return 404 since the image doesn't actually exist
        const error = new Error('No profile image found');
        error.statusCode = 404;
        return next(error);
      }

      const error = new Error('Failed to generate image URL: ' + downloadResult.error);
      error.statusCode = 500;
      return next(error);
    }

    res.json({
      imageUrl: downloadResult.url,
      s3Key: targetUser.profileImageS3Key,
      expiresAt: new Date(Date.now() + 3600000).toISOString()
    });

  } catch (error) {
    console.error('Get staff profile image error:', error);
    next(error);
  }
});

// Delete staff profile image
router.delete('/:userId', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = req.user;

    // Get user record
    const userParams = {
      TableName: 'clinic_users',
      Key: { userId }
    };

    const userResult = await docClient.send(new GetCommand(userParams));
    if (!userResult.Item) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    const targetUser = userResult.Item;

    // Authorization check - users can access their own image, super_admin can access anyone, clinic_admin can access clinic staff
    if (user.userId !== userId) { // Not accessing own profile
      if (user.role === 'staff') {
        const error = new Error('Staff members can only access their own profile image');
        error.statusCode = 403;
        return next(error);
      }
      if (user.role === 'clinic_admin' && user.clinicId !== targetUser.clinicId) {
        const error = new Error('Access denied - different clinic');
        error.statusCode = 403;
        return next(error);
      }
    }

    // Check if user has profile image
    if (!targetUser.profileImageS3Key) {
      const error = new Error('No profile image found');
      error.statusCode = 404;
      return next(error);
    }

    // Delete image from S3
    const deleteResult = await deleteFileFromS3(targetUser.profileImageS3Key);
    
    if (!deleteResult.success) {
      console.error('Failed to delete image from S3:', deleteResult.error);
      // Continue with database update even if S3 deletion fails
    }

    // Remove image references from user record
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: 'REMOVE profileImageS3Key, profileImageUrl SET updatedAt = :updatedAt, updatedBy = :updatedBy',
      ExpressionAttributeValues: {
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ message: 'Profile image deleted successfully' });

  } catch (error) {
    console.error('Delete staff profile image error:', error);
    next(error);
  }
});

module.exports = router;