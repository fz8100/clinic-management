# AWS S3 Setup for File Storage

The clinic management system now uses AWS S3 for secure file storage instead of local file storage.

## Required Environment Variables

Add these to your `.env` file in the backend directory:

```env
# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here
AWS_S3_BUCKET=clinic-management-files
```

## AWS S3 Bucket Setup

1. **Create S3 Bucket**:
   - Go to AWS S3 Console
   - Create a new bucket named `clinic-management-files` (or your preferred name)
   - Choose your preferred region (e.g., `us-east-1`)

2. **Configure Bucket Permissions**:
   - Disable "Block all public access" if you need public access
   - Set up CORS configuration if needed for frontend access

3. **Create IAM User**:
   - Go to AWS IAM Console
   - Create a new user with programmatic access
   - Attach the following policy:

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "s3:GetObject",
                "s3:PutObject",
                "s3:DeleteObject"
            ],
            "Resource": "arn:aws:s3:::clinic-management-files/*"
        },
        {
            "Effect": "Allow",
            "Action": [
                "s3:ListBucket"
            ],
            "Resource": "arn:aws:s3:::clinic-management-files"
        }
    ]
}
```

4. **Get Access Keys**:
   - Copy the Access Key ID and Secret Access Key
   - Add them to your environment variables

## File Storage Structure

Files are organized in S3 with the following structure:
```
clinic-management-files/
└── patient-files/
    └── {patientId}/
        └── {fileId}-{timestamp}.{extension}
```

## Features

- **Secure Upload**: Files are uploaded directly to S3 with proper access controls
- **Signed URLs**: Download URLs are generated with 1-hour expiration for security
- **File Metadata**: File information is stored in DynamoDB for quick access
- **File Types**: Supports images, PDFs, Word docs, spreadsheets, and text files
- **Size Limit**: 2MB maximum file size
- **Categories**: Files can be categorized (medical, lab, imaging, insurance, etc.)

## API Endpoints

- `GET /api/patient-files/:patientId` - Get all files for a patient
- `POST /api/patient-files/:patientId/upload` - Upload a new file
- `GET /api/patient-files/:patientId/download/:fileId` - Get download URL
- `DELETE /api/patient-files/:patientId/:fileId` - Delete a file

## Security Features

- All uploads require authentication and authorization
- Files are stored with unique identifiers to prevent conflicts
- Download URLs expire after 1 hour
- Proper clinic-based access control
- HIPAA-compliant audit logging