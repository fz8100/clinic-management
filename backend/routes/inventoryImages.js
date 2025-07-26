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
    fileSize: 5 * 1024 * 1024 // 5MB limit for product images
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

// Upload product image
router.post('/upload/:productId', authenticate, authorize('super_admin', 'clinic_admin'), (req, res) => {
  upload.single('productImage')(req, res, async (err) => {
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
      const { productId } = req.params;
      const user = req.user;

      // Verify product exists and current user has access
      const productParams = {
        TableName: 'clinic_inventory',
        Key: { productId }
      };

      const productResult = await docClient.send(new GetCommand(productParams));
      if (!productResult.Item) {
        const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
      }

      const product = productResult.Item;

      // Authorization check - super_admin can update any product, clinic_admin can update clinic products
      if (user.role !== 'super_admin') {
        if (user.clinicId !== product.clinicId) {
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

      // Delete old product image if exists
      if (product.productImageS3Key) {
        await deleteFileFromS3(product.productImageS3Key);
      }

      // Upload new image to S3 with product-specific path
      const uploadResult = await uploadFileToS3(
        req.file.buffer,
        s3FileName,
        req.file.mimetype,
        `inventory/${productId}`
      );

      if (!uploadResult.success) {
        const error = new Error('Failed to upload image to S3: ' + uploadResult.error);
        error.statusCode = 500;
        return next(error);
      }

      // Update product record with new image info
      const updateParams = {
        TableName: 'clinic_inventory',
        Key: { productId },
        UpdateExpression: 'SET productImageS3Key = :s3Key, productImageUrl = :imageUrl, updatedAt = :updatedAt, updatedBy = :updatedBy',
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
        message: 'Product image uploaded successfully',
        imageId: imageId,
        s3Key: uploadResult.key
      });

    } catch (error) {
      console.error('Upload product image error:', error);
      next(error);
    }
  });
});

// Get product image (signed URL)
router.get('/:productId/image', authenticate, async (req, res, next) => {
  try {
    const { productId } = req.params;
    const user = req.user;

    // Get product record
    const productParams = {
      TableName: 'clinic_inventory',
      Key: { productId }
    };

    const productResult = await docClient.send(new GetCommand(productParams));
    if (!productResult.Item) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
    }

    const product = productResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== product.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Check if product has image
    if (!product.productImageS3Key) {
      const error = new Error('No product image found');
      error.statusCode = 404;
      return next(error);
    }

    // Get signed URL for image download
    const downloadResult = await getFileDownloadUrl(product.productImageS3Key, 3600); // 1 hour expiration
    
    if (!downloadResult.success) {
      const error = new Error('Failed to generate image URL: ' + downloadResult.error);
        error.statusCode = 500;
        return next(error);
    }

    res.json({
      imageUrl: downloadResult.url,
      s3Key: product.productImageS3Key
    });

  } catch (error) {
    console.error('Get product image error:', error);
    next(error);
  }
});

// Delete product image
router.delete('/:productId/image', authenticate, authorize('super_admin', 'clinic_admin'), async (req, res, next) => {
  try {
    const { productId } = req.params;
    const user = req.user;

    // Get product record
    const productParams = {
      TableName: 'clinic_inventory',
      Key: { productId }
    };

    const productResult = await docClient.send(new GetCommand(productParams));
    if (!productResult.Item) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      return next(error);
    }

    const product = productResult.Item;

    // Authorization check
    if (user.role !== 'super_admin' && user.clinicId !== product.clinicId) {
      const error = new Error('Access denied');
      error.statusCode = 403;
      return next(error);
    }

    // Check if product has image
    if (!product.productImageS3Key) {
      const error = new Error('No product image found');
      error.statusCode = 404;
      return next(error);
    }

    // Delete image from S3
    const deleteResult = await deleteFileFromS3(product.productImageS3Key);
    
    if (!deleteResult.success) {
      console.error('Failed to delete image from S3:', deleteResult.error);
      // Continue with database update even if S3 deletion fails
    }

    // Remove image references from product record
    const updateParams = {
      TableName: 'clinic_inventory',
      Key: { productId },
      UpdateExpression: 'REMOVE productImageS3Key, productImageUrl SET updatedAt = :updatedAt, updatedBy = :updatedBy',
      ExpressionAttributeValues: {
        ':updatedAt': new Date().toISOString(),
        ':updatedBy': user.userId
      }
    };

    await docClient.send(new UpdateCommand(updateParams));

    res.json({ message: 'Product image deleted successfully' });

  } catch (error) {
    console.error('Delete product image error:', error);
    next(error);
  }
});

module.exports = router;