// Helper function to ensure CORS headers are always present
const ensureCorsHeaders = (req, res) => {
  const origin = req.headers.origin;
  
  // Get allowed origins from environment variables or defaults
  const getAllowedOrigins = () => {
    if (process.env.NODE_ENV === 'production') {
      // Production: Use environment variable or fallback
      const prodOrigins = process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || 'https://your-clinic-domain.com';
      return prodOrigins.split(',').map(origin => origin.trim());
    } else {
      // Development: Include all possible local variants
      const devOrigins = [
        'http://localhost:3000',
        'https://localhost:3000',
        'http://127.0.0.1:3000',
        'https://127.0.0.1:3000'
      ];
      
      // Add custom dev URLs from environment
      if (process.env.DEV_FRONTEND_URL) {
        devOrigins.push(...process.env.DEV_FRONTEND_URL.split(',').map(url => url.trim()));
      }
      
      return devOrigins;
    }
  };

  const allowedOrigins = getAllowedOrigins();

  // More flexible origin checking for development
  const isOriginAllowed = (requestOrigin) => {
    if (!requestOrigin) return false;
    
    if (process.env.NODE_ENV === 'development') {
      // In development, be more lenient with localhost variations
      const originUrl = new URL(requestOrigin);
      const isLocalhost = ['localhost', '127.0.0.1'].includes(originUrl.hostname);
      const isPort3000 = originUrl.port === '3000' || originUrl.port === '';
      
      if (isLocalhost && (isPort3000 || allowedOrigins.includes(requestOrigin))) {
        return true;
      }
    }
    
    return allowedOrigins.includes(requestOrigin);
  };

  if (isOriginAllowed(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control, X-CSRF-Token');
    res.header('Access-Control-Expose-Headers', 'Authorization, X-Total-Count');
    res.header('Access-Control-Max-Age', '86400'); // Cache preflight for 24 hours
  } else if (process.env.NODE_ENV === 'development') {
    // Log rejected origins in development for debugging
    console.warn(`CORS: Rejected origin ${origin}. Allowed origins:`, allowedOrigins);
  }
};

// CORS debugging middleware for development
const corsDebugger = (req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`🔍 CORS Debug - ${req.method} ${req.path}:`, {
      origin: req.headers.origin,
      userAgent: req.headers['user-agent']?.substring(0, 50) + '...',
      referer: req.headers.referer,
      timestamp: new Date().toISOString()
    });
  }
  next();
};

// Enhanced preflight handler
const handlePreflight = (req, res) => {
  const origin = req.headers.origin;
  
  if (process.env.NODE_ENV === 'development') {
    console.log(`✈️  Preflight request from: ${origin}`);
  }
  
  ensureCorsHeaders(req, res);
  
  // Additional preflight headers for complex requests
  if (origin) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control, X-CSRF-Token');
    res.header('Access-Control-Max-Age', '86400');
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  
  res.status(200).end();
};

module.exports = {
  ensureCorsHeaders,
  corsDebugger,
  handlePreflight
};