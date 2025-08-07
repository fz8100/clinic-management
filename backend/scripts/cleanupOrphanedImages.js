const { docClient } = require('../config/database');
const { ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { checkFileExists } = require('../config/s3');

/**
 * Script to clean up orphaned image references in the database
 * Removes profileImageS3Key and profileImageUrl from records where the S3 file doesn't exist
 */
async function cleanupOrphanedImages() {
  console.log('Starting cleanup of orphaned image references...\n');

  try {
    // Scan all users with profile images
    const usersParams = {
      TableName: 'clinic_users',
      FilterExpression: 'attribute_exists(profileImageS3Key)'
    };

    const usersResult = await docClient.send(new ScanCommand(usersParams));
    console.log(`Found ${usersResult.Items.length} users with profile images`);

    let cleanedCount = 0;
    let validCount = 0;

    for (const user of usersResult.Items) {
      console.log(`Checking user ${user.userId} (${user.email}): ${user.profileImageS3Key}`);
      
      // Check if file exists in S3
      const fileExists = await checkFileExists(user.profileImageS3Key);
      
      if (!fileExists.success) {
        console.log(`  ❌ File not found in S3, cleaning up database record...`);
        
        // Remove the orphaned reference
        const updateParams = {
          TableName: 'clinic_users',
          Key: { userId: user.userId },
          UpdateExpression: 'REMOVE profileImageS3Key, profileImageUrl SET updatedAt = :updatedAt',
          ExpressionAttributeValues: {
            ':updatedAt': new Date().toISOString()
          }
        };

        try {
          await docClient.send(new UpdateCommand(updateParams));
          console.log(`  ✅ Successfully cleaned up user ${user.email}`);
          cleanedCount++;
        } catch (error) {
          console.error(`  ❌ Failed to clean up user ${user.email}:`, error.message);
        }
      } else {
        console.log(`  ✅ File exists in S3`);
        validCount++;
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`- Valid images: ${validCount}`);
    console.log(`- Cleaned up orphaned records: ${cleanedCount}`);
    console.log(`- Total processed: ${usersResult.Items.length}`);

  } catch (error) {
    console.error('Error during cleanup:', error);
  }
}

// Run the cleanup if this script is executed directly
if (require.main === module) {
  cleanupOrphanedImages()
    .then(() => {
      console.log('\n🎉 Cleanup completed!');
      process.exit(0);
    })
    .catch(error => {
      console.error('Cleanup failed:', error);
      process.exit(1);
    });
}

module.exports = cleanupOrphanedImages;