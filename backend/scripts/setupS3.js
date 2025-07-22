require('dotenv').config();
const { S3Client, CreateBucketCommand, HeadBucketCommand, PutBucketCorsCommand } = require('@aws-sdk/client-s3');

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  }
});

const S3_BUCKET = process.env.AWS_S3_BUCKET || 'clinic-management-files';

async function setupS3() {
  console.log('🔧 Setting up AWS S3 bucket...');
  
  try {
    // Check if bucket exists
    console.log(`Checking if bucket "${S3_BUCKET}" exists...`);
    
    try {
      await s3Client.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
      console.log(`✅ Bucket "${S3_BUCKET}" already exists and is accessible`);
    } catch (error) {
      if (error.name === 'NoSuchBucket' || error.name === 'NotFound') {
        console.log(`Bucket "${S3_BUCKET}" does not exist. Creating...`);
        
        // Create bucket
        const createCommand = new CreateBucketCommand({
          Bucket: S3_BUCKET,
          CreateBucketConfiguration: process.env.AWS_REGION !== 'us-east-1' ? {
            LocationConstraint: process.env.AWS_REGION
          } : undefined
        });
        
        await s3Client.send(createCommand);
        console.log(`✅ Bucket "${S3_BUCKET}" created successfully`);
      } else {
        throw error;
      }
    }

    // Configure CORS for the bucket
    console.log('Configuring CORS policy...');
    const corsConfiguration = {
      CORSRules: [
        {
          AllowedHeaders: ['*'],
          AllowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD'],
          AllowedOrigins: ['http://localhost:3000', 'https://localhost:3000'],
          ExposeHeaders: ['ETag'],
          MaxAgeSeconds: 3000
        }
      ]
    };

    const corsCommand = new PutBucketCorsCommand({
      Bucket: S3_BUCKET,
      CORSConfiguration: corsConfiguration
    });

    try {
      await s3Client.send(corsCommand);
      console.log('✅ CORS configuration applied successfully');
    } catch (corsError) {
      console.log('⚠️  Warning: Could not set CORS configuration:', corsError.message);
      console.log('   You may need to configure CORS manually in the AWS console');
    }

    console.log('\n🎉 S3 setup completed successfully!');
    console.log(`\nBucket Configuration:`);
    console.log(`- Name: ${S3_BUCKET}`);
    console.log(`- Region: ${process.env.AWS_REGION || 'us-east-1'}`);
    console.log(`- URL: https://${S3_BUCKET}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com`);
    
    console.log(`\nFile organization:`);
    console.log(`- Patient files: ${S3_BUCKET}/patient-files/{patientId}/`);
    console.log(`- Staff images: ${S3_BUCKET}/staff-images/{userId}/`);
    console.log(`- Inventory images: ${S3_BUCKET}/inventory/{productId}/`);

  } catch (error) {
    console.error('❌ Error setting up S3:', error);
    
    if (error.name === 'CredentialsError' || error.name === 'InvalidAccessKeyId') {
      console.error('\n🔐 AWS Credentials Error:');
      console.error('Please check your AWS credentials in the .env file:');
      console.error('- AWS_ACCESS_KEY_ID');
      console.error('- AWS_SECRET_ACCESS_KEY');
      console.error('- AWS_REGION');
    } else if (error.name === 'BucketAlreadyOwnedByYou') {
      console.log(`✅ Bucket "${S3_BUCKET}" already exists and is owned by you`);
    } else if (error.name === 'BucketAlreadyExists') {
      console.error(`❌ Bucket name "${S3_BUCKET}" is already taken by another AWS account`);
      console.error('Please change the AWS_S3_BUCKET name in your .env file');
    }
    
    process.exit(1);
  }
  
  process.exit(0);
}

setupS3();