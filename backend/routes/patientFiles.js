const { QueryCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const express = require('express');
const { body, validationResult } = require('express-validator');
const { docClient } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadFileToS3, getFileDownloadUrl, deleteFileFromS3 } = require('../config/s3');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const router = express.Router();

// Configure multer for memory storage (files will be uploaded to S3)
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB limit
  },
  fileFilter: function (req, file, cb) {
    // Allow common file types
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain', 'text/csv', 'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'), false);
    }
  }
});

// Get files for a patient
router.get('/:patientId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const user = req.user;

    // Verify patient exists and user has access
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

    // Check clinic access
    if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get patient files
    const params = {
      TableName: 'clinic_patient_files',
      IndexName: 'patient-files-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Get newest first
    };

    const result = await docClient.send(new QueryCommand(params));
    
    res.json({
      files: result.Items || [],
      count: result.Items ? result.Items.length : 0
    });

  } catch (error) {
    console.error('Get patient files error:', error);
    next(error);
  }
});

// Upload new file to S3
router.post('/:patientId/upload', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const error = new Error('File size exceeds 2MB limit');
      error.statusCode = 400;
      return next(error);
      }
      const error = new Error('File upload error: ' + err.message);
        error.statusCode = 400;
        return next(error);
    } else if (err) {
      const error = new Error(err.message);
        error.statusCode = 400;
        return next(error);
    }

    if (!req.file) {
      const error = new Error('No file provided');
      error.statusCode = 400;
      return next(error);
    }

    try {
      const { patientId } = req.params;
      const { description, category } = req.body;
      const user = req.user;

      // Verify patient exists and user has access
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

      // Check clinic access
      if (user.role !== 'super_admin' && user.clinicId !== patientResult.Item.clinicId) {
        const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
      }

      const fileId = uuidv4();
      const now = new Date().toISOString();

      // Generate unique filename for S3
      const fileExtension = req.file.originalname.split('.').pop();
      const s3FileName = `${fileId}-${Date.now()}.${fileExtension}`;

      // Upload file to S3
      const uploadResult = await uploadFileToS3(
        req.file.buffer,
        s3FileName,
        req.file.mimetype,
        `patient-files/${patientId}`,
        { 'patient-id': patientId }
      );

      if (!uploadResult.success) {
        const error = new Error('Failed to upload file to S3: ' + uploadResult.error);
        error.statusCode = 500;
        return next(error);
      }

      // Save file record to DynamoDB
      const fileRecord = {
        fileId,
        patientId,
        clinicId: patientResult.Item.clinicId,
        originalName: req.file.originalname,
        filename: s3FileName,
        s3Key: uploadResult.key,
        s3Url: uploadResult.url,
        mimetype: req.file.mimetype,
        size: req.file.size,
        description: description || '',
        category: category || 'general',
        isPrivate: false,
        uploadedAt: now,
        uploadedBy: user.userId,
        uploadedByName: `${user.firstName || 'Unknown'} ${user.lastName || 'User'}`,
        downloadCount: 0
      };

      const params = {
        TableName: 'clinic_patient_files',
        Item: fileRecord
      };

      await docClient.send(new PutCommand(params));

      // Return file record (without sensitive S3 info)
      const responseRecord = {
        ...fileRecord,
        s3Key: undefined, // Don't expose S3 key in response
        s3Url: undefined  // Don't expose direct S3 URL
      };

      res.status(201).json({
        message: 'File uploaded successfully',
        file: responseRecord
      });

    } catch (error) {
      console.error('Upload patient file error:', error);
      console.error('Error stack:', error.stack);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        code: error.code
      });
      res.status(500).json({ 
        error: 'Failed to upload file',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  });
});

// Download file (get signed URL)
router.get('/:patientId/download/:fileId', authenticate, authorize('super_admin', 'clinic_admin', 'staff'), async (req, res, next) => {
  try {
    const { patientId, fileId } = req.params;
    const user = req.user;

    // Get file record
    const fileParams = {
      TableName: 'clinic_patient_files',
      Key: { fileId, patientId }
    };

    const fileResult = await docClient.send(new GetCommand(fileParams));
    if (!fileResult.Item) {
      const error = new Error('File not found');
      error.statusCode = 404;
      return next(error);
    }

    const fileRecord = fileResult.Item;

    // Verify clinic access
    if (user.role !== 'super_admin' && user.clinicId !== fileRecord.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Get signed URL for file download
    const downloadResult = await getFileDownloadUrl(fileRecord.s3Key);
    
    if (!downloadResult.success) {
      const error = new Error('Failed to generate download URL: ' + downloadResult.error);
        error.statusCode = 500;
        return next(error);
    }

    res.json({
      downloadUrl: downloadResult.url,
      filename: fileRecord.originalName,
      mimetype: fileRecord.mimetype,
      size: fileRecord.size
    });

  } catch (error) {
    console.error('Download patient file error:', error);
    next(error);
  }
});

// Delete file
router.delete('/:patientId/:fileId', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { patientId, fileId } = req.params;
    const user = req.user;

    // Get file record
    const fileParams = {
      TableName: 'clinic_patient_files',
      Key: { fileId, patientId }
    };

    const fileResult = await docClient.send(new GetCommand(fileParams));
    if (!fileResult.Item) {
      const error = new Error('File not found');
      error.statusCode = 404;
      return next(error);
    }

    const fileRecord = fileResult.Item;

    // Verify clinic access
    if (user.role !== 'super_admin' && user.clinicId !== fileRecord.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Delete file from S3
    const deleteResult = await deleteFileFromS3(fileRecord.s3Key);
    
    if (!deleteResult.success) {
      console.error('Failed to delete file from S3:', deleteResult.error);
      // Continue with database deletion even if S3 deletion fails
    }

    // Delete file record from DynamoDB
    const deleteParams = {
      TableName: 'clinic_patient_files',
      Key: { fileId, patientId }
    };

    await docClient.send(new DeleteCommand(deleteParams));

    res.json({ message: 'File deleted successfully' });

  } catch (error) {
    console.error('Delete patient file error:', error);
    next(error);
  }
});

module.exports = router;