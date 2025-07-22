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
router.post('/upload/:userId', authenticate, authorize('super_admin', 'clinic_admin'), (req, res) => {
  upload.single('profileImage')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image size exceeds 5MB limit' });
      }
      return res.status(400).json({ error: 'Image upload error: ' + err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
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
        return res.status(404).json({ error: 'User not found' });
      }

      const targetUser = userResult.Item;

      // Authorization check - super_admin can update anyone, clinic_admin can update clinic staff
      if (user.role !== 'super_admin') {
        if (user.clinicId !== targetUser.clinicId) {
          return res.status(403).json({ error: 'Access denied' });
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
        return res.status(500).json({ error: 'Failed to upload image to S3: ' + uploadResult.error });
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
      res.status(500).json({ error: 'Failed to upload profile image' });
    }
  });
});

// Get staff profile image (signed URL)
router.get('/:userId/image', authenticate, async (req, res) => {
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
      return res.status(404).json({ error: 'User not found' });
    }

    const targetUser = userResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== targetUser.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if user has profile image
    if (!targetUser.profileImageS3Key) {
      return res.status(404).json({ error: 'No profile image found' });
    }

    // Get signed URL for image download
    const downloadResult = await getFileDownloadUrl(targetUser.profileImageS3Key, 3600); // 1 hour expiration
    
    if (!downloadResult.success) {
      return res.status(500).json({ error: 'Failed to generate image URL: ' + downloadResult.error });
    }

    res.json({
      imageUrl: downloadResult.url,
      s3Key: targetUser.profileImageS3Key
    });

  } catch (error) {
    console.error('Get staff profile image error:', error);
    res.status(500).json({ error: 'Failed to get profile image' });
  }
});

// Delete staff profile image
router.delete('/:userId/image', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res) => {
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
      return res.status(404).json({ error: 'User not found' });
    }

    const targetUser = userResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== targetUser.clinicId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if user has profile image
    if (!targetUser.profileImageS3Key) {
      return res.status(404).json({ error: 'No profile image found' });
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
    res.status(500).json({ error: 'Failed to delete profile image' });
  }
});

module.exports = router;