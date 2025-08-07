const { getFileDownloadUrl, checkFileExists } = require('../config/s3');

/**
 * Cache for signed URLs to prevent excessive S3 API calls
 * Key: S3 key, Value: { url, expiresAt }
 */
const signedUrlCache = new Map();

/**
 * Cache expiry buffer - refresh URLs 5 minutes before they expire
 */
const CACHE_BUFFER_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Generate signed URL with caching
 * @param {string} s3Key - S3 object key
 * @param {number} expirationSeconds - URL expiration in seconds (default: 1 hour)
 * @returns {Promise<{url: string, expiresAt: string} | null>}
 */
async function getCachedSignedUrl(s3Key, expirationSeconds = 3600) {
  if (!s3Key) return null;

  const cacheKey = s3Key;
  const now = new Date().getTime();
  
  // Check if we have a valid cached URL
  const cached = signedUrlCache.get(cacheKey);
  if (cached && new Date(cached.expiresAt).getTime() - now > CACHE_BUFFER_MS) {
    return cached;
  }

  try {
    // Generate new signed URL
    const result = await getFileDownloadUrl(s3Key, expirationSeconds);
    if (!result.success) {
      console.error(`Failed to generate signed URL for ${s3Key}:`, result.error);
      return null;
    }

    const signedUrlData = {
      url: result.url,
      expiresAt: new Date(now + (expirationSeconds * 1000)).toISOString()
    };

    // Cache the result
    signedUrlCache.set(cacheKey, signedUrlData);
    
    return signedUrlData;
  } catch (error) {
    console.error(`Error generating signed URL for ${s3Key}:`, error);
    return null;
  }
}

/**
 * Batch generate signed URLs for multiple S3 keys
 * @param {string[]} s3Keys - Array of S3 keys
 * @param {number} expirationSeconds - URL expiration in seconds
 * @returns {Promise<Object>} Map of s3Key -> {url, expiresAt}
 */
async function getBatchSignedUrls(s3Keys, expirationSeconds = 3600) {
  const results = {};
  
  // Process in batches to avoid overwhelming S3
  const batchSize = 10;
  for (let i = 0; i < s3Keys.length; i += batchSize) {
    const batch = s3Keys.slice(i, i + batchSize);
    const promises = batch.map(s3Key => getCachedSignedUrl(s3Key, expirationSeconds));
    const batchResults = await Promise.all(promises);
    
    batch.forEach((s3Key, index) => {
      results[s3Key] = batchResults[index];
    });
  }
  
  return results;
}

/**
 * Add image data to user/patient objects
 * @param {Object} user - User or patient object
 * @param {number} expirationSeconds - URL expiration in seconds
 * @returns {Promise<Object>} User object with image data
 */
async function addImageData(user, expirationSeconds = 3600) {
  if (!user.profileImageS3Key) {
    return {
      ...user,
      profileImage: {
        hasImage: false,
        imageUrl: null,
        s3Key: null,
        expiresAt: null
      }
    };
  }

  // Check if file exists in S3 first
  const fileExists = await checkFileExists(user.profileImageS3Key);
  if (!fileExists.success) {
    console.warn(`File not found in S3 for user ${user.userId}: ${user.profileImageS3Key}. Cleaning up database record.`);
    
    // File doesn't exist, return no image data (this will cause the frontend to show fallback)
    return {
      ...user,
      profileImage: {
        hasImage: false,
        imageUrl: null,
        s3Key: null,
        expiresAt: null,
        _orphaned: true // Mark as orphaned for potential cleanup
      }
    };
  }

  const signedUrlData = await getCachedSignedUrl(user.profileImageS3Key, expirationSeconds);
  
  return {
    ...user,
    profileImage: {
      hasImage: true,
      imageUrl: signedUrlData?.url || null,
      s3Key: user.profileImageS3Key,
      expiresAt: signedUrlData?.expiresAt || null
    },
    // Keep legacy fields for backward compatibility
    profileImageS3Key: user.profileImageS3Key,
    profileImageUrl: user.profileImageUrl
  };
}

/**
 * Add image data to arrays of users/patients
 * @param {Object[]} users - Array of user or patient objects
 * @param {number} expirationSeconds - URL expiration in seconds
 * @returns {Promise<Object[]>} Array with image data added
 */
async function addImageDataBatch(users, expirationSeconds = 3600) {
  // Extract all S3 keys that exist
  const s3Keys = users
    .filter(user => user.profileImageS3Key)
    .map(user => user.profileImageS3Key);

  // Batch generate signed URLs
  const signedUrls = await getBatchSignedUrls(s3Keys, expirationSeconds);

  // Add image data to each user
  return users.map(user => {
    if (!user.profileImageS3Key) {
      return {
        ...user,
        profileImage: {
          hasImage: false,
          imageUrl: null,
          s3Key: null,
          expiresAt: null
        }
      };
    }

    const signedUrlData = signedUrls[user.profileImageS3Key];
    
    return {
      ...user,
      profileImage: {
        hasImage: true,
        imageUrl: signedUrlData?.url || null,
        s3Key: user.profileImageS3Key,
        expiresAt: signedUrlData?.expiresAt || null
      },
      // Keep legacy fields for backward compatibility
      profileImageS3Key: user.profileImageS3Key,
      profileImageUrl: user.profileImageUrl
    };
  });
}

/**
 * Clear expired URLs from cache
 */
function cleanExpiredCache() {
  const now = new Date().getTime();
  for (const [key, value] of signedUrlCache.entries()) {
    if (new Date(value.expiresAt).getTime() <= now) {
      signedUrlCache.delete(key);
    }
  }
}

// Clean cache every 10 minutes
setInterval(cleanExpiredCache, 10 * 60 * 1000);

/**
 * Clean up orphaned database records where S3 files don't exist
 * @param {string} userId - User ID to clean up
 * @param {string} s3Key - S3 key that doesn't exist
 */
async function cleanupOrphanedImageRecord(userId, s3Key) {
  try {
    const { docClient } = require('../config/database');
    const { UpdateCommand } = require('@aws-sdk/lib-dynamodb');
    
    console.log(`Cleaning up orphaned image record for user ${userId}: ${s3Key}`);
    
    const updateParams = {
      TableName: 'clinic_users',
      Key: { userId },
      UpdateExpression: 'REMOVE profileImageS3Key, profileImageUrl SET updatedAt = :updatedAt',
      ConditionExpression: 'attribute_exists(userId) AND profileImageS3Key = :s3Key',
      ExpressionAttributeValues: {
        ':updatedAt': new Date().toISOString(),
        ':s3Key': s3Key
      }
    };

    await docClient.send(new UpdateCommand(updateParams));
    console.log(`Successfully cleaned up orphaned image record for user ${userId}`);
  } catch (error) {
    console.error(`Failed to clean up orphaned image record for user ${userId}:`, error);
  }
}

module.exports = {
  getCachedSignedUrl,
  getBatchSignedUrls,
  addImageData,
  addImageDataBatch,
  cleanupOrphanedImageRecord
};