const crypto = require('crypto');

// Encryption configuration for HIPAA compliance
const algorithm = 'aes-256-gcm';
const keyLength = 32; // 256 bits
const ivLength = 16; // 128 bits
const tagLength = 16; // 128 bits

// Generate or use environment encryption key
const getEncryptionKey = () => {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || key.length !== keyLength) { // 32 characters for 256-bit key
    throw new Error('ENCRYPTION_KEY must be exactly 32 characters');
  }
  return Buffer.from(key, 'utf8');
};

// Encrypt PHI (Protected Health Information)
const encryptPHI = (plaintext) => {
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(ivLength);
    const cipher = crypto.createCipherGCM(algorithm, key, iv);
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    
    // Return base64 encoded string with IV and tag
    const result = {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex')
    };
    
    return Buffer.from(JSON.stringify(result)).toString('base64');
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
};

// Decrypt PHI
const decryptPHI = (encryptedData) => {
  try {
    const key = getEncryptionKey();
    const data = JSON.parse(Buffer.from(encryptedData, 'base64').toString('utf8'));
    
    const iv = Buffer.from(data.iv, 'hex');
    const tag = Buffer.from(data.tag, 'hex');
    const encrypted = data.encrypted;
    
    const decipher = crypto.createDecipherGCM(algorithm, key, iv);
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
};

// Hash sensitive data for searching (one-way hash)
const hashForSearch = (data) => {
  try {
    const hash = crypto.createHash('sha256');
    hash.update(data.toLowerCase().trim());
    return hash.digest('hex');
  } catch (error) {
    console.error('Hashing error:', error);
    throw new Error('Failed to hash data');
  }
};

// Generate secure random tokens
const generateSecureToken = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

// Validate data integrity
const createDataIntegrityHash = (data) => {
  try {
    const key = getEncryptionKey();
    const hmac = crypto.createHmac('sha256', key);
    hmac.update(JSON.stringify(data));
    return hmac.digest('hex');
  } catch (error) {
    console.error('Integrity hash error:', error);
    throw new Error('Failed to create integrity hash');
  }
};

const verifyDataIntegrity = (data, hash) => {
  try {
    const calculatedHash = createDataIntegrityHash(data);
    return crypto.timingSafeEqual(
      Buffer.from(calculatedHash, 'hex'),
      Buffer.from(hash, 'hex')
    );
  } catch (error) {
    console.error('Integrity verification error:', error);
    return false;
  }
};

module.exports = {
  encryptPHI,
  decryptPHI,
  hashForSearch,
  generateSecureToken,
  createDataIntegrityHash,
  verifyDataIntegrity
};