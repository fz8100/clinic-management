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

// Upload patient profile image
router.post('/upload/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), (req, res, next) => {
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
      const { patientId } = req.params;
      const user = req.user;

      // Verify patient exists and current user has access
      const patientParams = {
        TableName: 'clinic_patients',
        Key: { patientId }
      };

      const patientResult = await docClient.send(new GetCommand(patientParams));
      if (!patientResult.Item) {
        const error = new Error('Patient not found');
        error.statusCode = 404;
        return next(error);
      }

      const patient = patientResult.Item;

      // Authorization check - super_admin can update anyone, clinic staff can update clinic patients
      if (user.role !== 'super_admin') {
        if (user.clinicId !== patient.clinicId) {
          const error = new Error('Access denied');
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
      if (patient.profileImageS3Key) {
        await deleteFileFromS3(patient.profileImageS3Key);
      }

      // Upload new image to S3
      const uploadResult = await uploadFileToS3(
        req.file.buffer,
        s3FileName,
        req.file.mimetype,
        `patient-images/${patientId}`,
        { 'patient-id': patientId }
      );

      if (!uploadResult.success) {
        const error = new Error('Failed to upload image to S3: ' + uploadResult.error);
        error.statusCode = 500;
        return next(error);
      }

      // Update patient record with new image info
      const updateParams = {
        TableName: 'clinic_patients',
        Key: { patientId },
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
        message: 'Patient profile image uploaded successfully',
        imageId: imageId,
        s3Key: uploadResult.key
      });

    } catch (error) {
      console.error('Upload patient profile image error:', error);
      next(error);
    }
  });
});

// Get patient profile image (signed URL)
router.get('/:patientId/image', authenticate, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Get patient record
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    const patient = patientResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== patient.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Check if patient has profile image
    if (!patient.profileImageS3Key) {
      const error = new Error('No profile image found');
      error.statusCode = 404;
      return next(error);
    }

    // Get signed URL for image download
    const downloadResult = await getFileDownloadUrl(patient.profileImageS3Key, 3600); // 1 hour expiration
    
    if (!downloadResult.success) {
      const error = new Error('Failed to generate image URL: ' + downloadResult.error);
        error.statusCode = 500;
        return next(error);
    }

    res.json({
      signedUrl: downloadResult.url,
      s3Key: patient.profileImageS3Key
    });

  } catch (error) {
    console.error('Get patient profile image error:', error);
    next(error);
  }
});

// Delete patient profile image
router.delete('/:patientId/image', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Get patient record
    const patientParams = {
      TableName: 'clinic_patients',
      Key: { patientId }
    };

    const patientResult = await docClient.send(new GetCommand(patientParams));
    if (!patientResult.Item) {
      const error = new Error('Patient not found');
      error.statusCode = 404;
      return next(error);
    }

    const patient = patientResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== patient.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Check if patient has profile image
    if (!patient.profileImageS3Key) {
      const error = new Error('No profile image found');
      error.statusCode = 404;
      return next(error);
    }

    // Delete image from S3
    const deleteResult = await deleteFileFromS3(patient.profileImageS3Key);
    
    if (!deleteResult.success) {
      console.error('Failed to delete image from S3:', deleteResult.error);
      // Continue with database update even if S3 deletion fails
    }

    // Remove image references from patient record
    const updateParams = {
      TableName: 'clinic_patients',
      Key: { patientId },
      UpdateExpression: 'REMOVE profileImageS3Key, profileImageUrl SET updatedAt = :updatedAt, updatedBy = :updatedBy',
      ExpressionAttributeValues: {
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ message: 'Patient profile image deleted successfully' });

  } catch (error) {
    console.error('Delete patient profile image error:', error);
    next(error);
  }
});

module.exports = router;