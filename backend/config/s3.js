const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

// Configure S3 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
});

const S3_BUCKET = process.env.AWS_S3_BUCKET || 'clinic-management-files';

// Helper function to upload file to S3
const uploadFileToS3 = async (fileBuffer, fileName, mimeType, folder, metadata = {}) => {
  const key = `${folder}/${fileName}`;
  
  const command = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: mimeType,
    Metadata: {
      'uploaded-at': new Date().toISOString(),
      ...metadata
    }
  });

  try {
    const result = await s3Client.send(command);
    console.log(`S3 upload successful: ${key}`);
    
    return {
      success: true,
      key: key,
      etag: result.ETag,
      url: `https://${S3_BUCKET}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`
    };
  } catch (error) {
    console.error('S3 upload error:', error.message);
    
    return {
      success: false,
      error: error.message
    };
  }
};

// Helper function to check if file exists in S3
const checkFileExists = async (key) => {
  const command = new HeadObjectCommand({
    Bucket: S3_BUCKET,
    Key: key
  });

  try {
    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
      console.warn(`S3 file not found: ${key}`);
      return { success: false, error: 'File not found in S3' };
    }
    console.error('S3 file check error:', error.message);
    return { success: false, error: error.message };
  }
};

// Helper function to get signed URL for file download
const getFileDownloadUrl = async (key, expiresIn = 3600) => {
  // First check if file exists
  const existsCheck = await checkFileExists(key);
  if (!existsCheck.success) {
    console.error(`File does not exist in S3: ${key}`);
    return {
      success: false,
      error: existsCheck.error
    };
  }

  const command = new GetObjectCommand({
    Bucket: S3_BUCKET,
    Key: key
  });

  try {
    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn });
    return {
      success: true,
      url: signedUrl
    };
  } catch (error) {
    console.error('S3 signed URL error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Helper function to delete file from S3
const deleteFileFromS3 = async (key) => {
  const command = new DeleteObjectCommand({
    Bucket: S3_BUCKET,
    Key: key
  });

  try {
    await s3Client.send(command);
    return {
      success: true
    };
  } catch (error) {
    console.error('S3 delete error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  s3Client,
  S3_BUCKET,
  uploadFileToS3,
  getFileDownloadUrl,
  deleteFileFromS3,
  checkFileExists
};