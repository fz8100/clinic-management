const crypto = require('crypto');

// Generate secure random password
const generatePassword = (length = 12) => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!';
  const charsetLength = charset.length;
  let password = '';
  
  // Ensure at least one character from each required type
  const requirements = [
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',     // uppercase
    'abcdefghijklmnopqrstuvwxyz',     // lowercase
    '0123456789',                     // numbers
    '@#$%&*!'                         // special characters
  ];
  
  // Add one character from each requirement
  requirements.forEach(req => {
    const randomIndex = crypto.randomInt(req.length);
    password += req[randomIndex];
  });
  
  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    const randomIndex = crypto.randomInt(charsetLength);
    password += charset[randomIndex];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

// Generate username from name and random suffix
const generateUsername = (firstName, lastName) => {
  const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, '');
  const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, '');
  const randomSuffix = crypto.randomInt(100, 999);
  
  return `${cleanFirst.substring(0, 3)}${cleanLast.substring(0, 3)}${randomSuffix}`;
};

module.exports = {
  generatePassword,
  generateUsername
};