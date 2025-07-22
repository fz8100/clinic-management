require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { uploadFileToS3 } = require('./config/s3');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());

// Configure multer
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: function (req, file, cb) {
    console.log('File received:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });
    cb(null, true);
  }
});

// Test upload endpoint without authentication
app.post('/test-upload', upload.single('file'), async (req, res) => {
  console.log('=== Test Upload Debug ===');
  console.log('Body:', req.body);
  console.log('File:', req.file ? {
    originalname: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size
  } : 'No file');

  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  try {
    console.log('Testing S3 upload...');
    
    const fileId = uuidv4();
    const fileExtension = req.file.originalname.split('.').pop();
    const s3FileName = `${fileId}-${Date.now()}.${fileExtension}`;

    console.log('Uploading to S3:', {
      fileName: s3FileName,
      folder: 'test-uploads',
      size: req.file.size,
      type: req.file.mimetype
    });

    const uploadResult = await uploadFileToS3(
      req.file.buffer,
      s3FileName,
      req.file.mimetype,
      'test-uploads',
      { 'test-upload': 'true' }
    );

    console.log('S3 Upload Result:', uploadResult);

    if (!uploadResult.success) {
      return res.status(500).json({ 
        error: 'Failed to upload to S3', 
        details: uploadResult.error 
      });
    }

    res.json({ 
      message: 'File uploaded successfully to S3',
      file: {
        originalName: req.file.originalname,
        s3Key: uploadResult.key,
        size: req.file.size
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Failed to upload file',
      details: error.message 
    });
  }
});

// Start test server
const PORT = 4381;
app.listen(PORT, () => {
  console.log(`Test upload server running on port ${PORT}`);
  console.log('Test endpoint: POST http://localhost:4381/test-upload');
  console.log('Use: curl -X POST -F "file=@path/to/your/file.txt" http://localhost:4381/test-upload');
});