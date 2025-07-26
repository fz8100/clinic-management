// Production CORS Security Validator
// This middleware provides additional security checks for production environments

const validateOriginSecurity = (origin) => {
  if (!origin) return false;
  
  try {
    const url = new URL(origin);
    
    // Security checks for production
    const securityChecks = {
      // Must use HTTPS in production
      httpsRequired: process.env.NODE_ENV === 'production' ? url.protocol === 'https:' : true,
      
      // Block suspicious patterns
      noLocalhost: process.env.NODE_ENV === 'production' ? 
        !['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname) : true,
      
      // Block IP addresses in production (should use domain names)
      noDirectIP: process.env.NODE_ENV === 'production' ?
        !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) : true,
      
      // Block suspicious ports
      safePort: process.env.NODE_ENV === 'production' ?
        ['', '443', '80'].includes(url.port) : true,
      
      // Domain validation pattern (basic)
      validDomain: /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(url.hostname) || 
                   ['localhost', '127.0.0.1'].includes(url.hostname)
    };
    
    const failed = Object.entries(securityChecks)
      .filter(([check, passed]) => !passed)
      .map(([check]) => check);
    
    if (failed.length > 0 && process.env.NODE_ENV === 'production') {
      console.warn(`🚨 Origin security check failed for ${origin}:`, failed);
      return false;
    }
    
    return true;
    
  } catch (error) {
    console.warn(`Invalid origin URL format: ${origin}`);
    return false;
  }
};

// Rate limiting for CORS preflight requests
const corsRateLimiter = new Map();

const checkCorsRateLimit = (origin, ip) => {
  if (process.env.NODE_ENV === 'development') return true;
  
  const key = `${origin || 'no-origin'}-${ip}`;
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  const maxRequests = 100; // max preflight requests per minute
  
  if (!corsRateLimiter.has(key)) {
    corsRateLimiter.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  const record = corsRateLimiter.get(key);
  
  if (now > record.resetTime) {
    // Reset the window
    corsRateLimiter.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (record.count >= maxRequests) {
    console.warn(`🚨 CORS rate limit exceeded for ${origin} (${ip})`);
    return false;
  }
  
  record.count++;
  return true;
};

// Enhanced security middleware for production
const corsSecurityMiddleware = (req, res, next) => {
  const origin = req.headers.origin;
  const ip = req.ip || req.connection.remoteAddress;
  
  // Check origin security
  if (origin && !validateOriginSecurity(origin)) {
    console.warn(`🚨 Blocked insecure origin: ${origin} from ${ip}`);
    return res.status(403).json({ 
      error: 'Origin not allowed by security policy',
      code: 'CORS_SECURITY_VIOLATION'
    });
  }
  
  // Check CORS rate limiting
  if (req.method === 'OPTIONS' && !checkCorsRateLimit(origin, ip)) {
    return res.status(429).json({ 
      error: 'CORS preflight rate limit exceeded',
      code: 'CORS_RATE_LIMIT'
    });
  }
  
  // Log suspicious activity in production
  if (process.env.NODE_ENV === 'production') {
    const suspiciousPatterns = [
      /script/i,
      /eval/i,
      /javascript/i,
      /<script/i,
      /onload/i
    ];
    
    const userAgent = req.headers['user-agent'] || '';
    const isSuspicious = suspiciousPatterns.some(pattern => 
      pattern.test(userAgent) || 
      (origin && pattern.test(origin))
    );
    
    if (isSuspicious) {
      console.warn(`🚨 Suspicious CORS request:`, {
        origin,
        userAgent: userAgent.substring(0, 100),
        ip,
        method: req.method,
        path: req.path,
        timestamp: new Date().toISOString()
      });
    }
  }
  
  next();
};

// Cleanup old rate limit records periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of corsRateLimiter.entries()) {
    if (now > record.resetTime) {
      corsRateLimiter.delete(key);
    }
  }
}, 300000); // Clean up every 5 minutes

module.exports = {
  validateOriginSecurity,
  corsSecurityMiddleware,
  checkCorsRateLimit
};