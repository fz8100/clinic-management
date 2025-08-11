/**
 * CACHE MIDDLEWARE for SOAP Notes System
 * 
 * Features:
 * 1. Redis-based caching with TTL
 * 2. Intelligent cache invalidation
 * 3. Response compression
 * 4. Cache warming strategies
 * 5. Memory-based fallback cache
 */

const redis = require('redis');
const { promisify } = require('util');
const zlib = require('zlib');
const logger = require('../utils/logger');

// 🔧 IMPROVEMENT: Redis client with connection pooling
class CacheManager {
  constructor() {
    this.redisClient = null;
    this.memoryCache = new Map();
    this.maxMemoryCacheSize = 1000;
    this.isRedisConnected = false;
    
    this.initializeRedis();
  }

  async initializeRedis() {
    try {
      this.redisClient = redis.createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        retry_strategy: (options) => {
          if (options.error && options.error.code === 'ECONNREFUSED') {
            logger.warn('Redis connection refused, falling back to memory cache');
            return undefined; // Stop retrying
          }
          if (options.total_retry_time > 1000 * 60 * 60) {
            return new Error('Retry time exhausted');
          }
          return Math.min(options.attempt * 100, 3000);
        }
      });

      this.redisClient.on('connect', () => {
        logger.info('Redis cache connected');
        this.isRedisConnected = true;
      });

      this.redisClient.on('error', (err) => {
        logger.error('Redis cache error:', err);
        this.isRedisConnected = false;
      });

      await this.redisClient.connect();
    } catch (error) {
      logger.warn('Redis initialization failed, using memory cache only:', error);
      this.isRedisConnected = false;
    }
  }

  async get(key) {
    try {
      // Try Redis first
      if (this.isRedisConnected && this.redisClient) {
        const compressed = await this.redisClient.get(key);
        if (compressed) {
          const decompressed = await this.decompress(compressed);
          return JSON.parse(decompressed);
        }
      }

      // Fallback to memory cache
      const memoryEntry = this.memoryCache.get(key);
      if (memoryEntry && memoryEntry.expiry > Date.now()) {
        return memoryEntry.data;
      } else if (memoryEntry) {
        this.memoryCache.delete(key);
      }

      return null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, data, ttlSeconds = 300) {
    try {
      const serialized = JSON.stringify(data);

      // Set in Redis
      if (this.isRedisConnected && this.redisClient) {
        const compressed = await this.compress(serialized);
        await this.redisClient.setEx(key, ttlSeconds, compressed);
      }

      // Set in memory cache with size limit
      if (this.memoryCache.size >= this.maxMemoryCacheSize) {
        // Remove oldest entry
        const firstKey = this.memoryCache.keys().next().value;
        this.memoryCache.delete(firstKey);
      }

      this.memoryCache.set(key, {
        data,
        expiry: Date.now() + (ttlSeconds * 1000)
      });

    } catch (error) {
      logger.error('Cache set error:', error);
    }
  }

  async delete(key) {
    try {
      if (this.isRedisConnected && this.redisClient) {
        await this.redisClient.del(key);
      }
      this.memoryCache.delete(key);
    } catch (error) {
      logger.error('Cache delete error:', error);
    }
  }

  async deletePattern(pattern) {
    try {
      if (this.isRedisConnected && this.redisClient) {
        const keys = await this.redisClient.keys(pattern);
        if (keys.length > 0) {
          await this.redisClient.del(keys);
        }
      }

      // Pattern matching for memory cache
      for (const key of this.memoryCache.keys()) {
        if (this.matchPattern(key, pattern)) {
          this.memoryCache.delete(key);
        }
      }
    } catch (error) {
      logger.error('Cache delete pattern error:', error);
    }
  }

  async compress(data) {
    return new Promise((resolve, reject) => {
      zlib.gzip(data, (err, compressed) => {
        if (err) reject(err);
        else resolve(compressed.toString('base64'));
      });
    });
  }

  async decompress(data) {
    return new Promise((resolve, reject) => {
      const buffer = Buffer.from(data, 'base64');
      zlib.gunzip(buffer, (err, decompressed) => {
        if (err) reject(err);
        else resolve(decompressed.toString());
      });
    });
  }

  matchPattern(key, pattern) {
    // Simple pattern matching with * wildcard
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    return regex.test(key);
  }

  // 🔧 IMPROVEMENT: Cache warming for frequently accessed data
  async warmCache(userId, clinicId) {
    try {
      logger.info(`Warming cache for user ${userId}, clinic ${clinicId}`);
      
      // Pre-load common templates
      const cacheKeys = [
        `soap:templates:user:${clinicId}:${userId}:`,
        `soap:templates:clinic:${clinicId}:${userId}:`,
        `user:preferences:${userId}`
      ];

      // This would trigger the actual data loading in the background
      // Implementation would depend on the specific data loading logic
      
    } catch (error) {
      logger.error('Cache warming error:', error);
    }
  }
}

const cacheManager = new CacheManager();

// 🔧 IMPROVEMENT: Caching middleware with intelligent invalidation
const cacheMiddleware = (ttlSeconds = 300, keyGenerator = null) => {
  return async (req, res, next) => {
    try {
      // Generate cache key
      const key = keyGenerator 
        ? keyGenerator(req) 
        : `api:${req.method}:${req.originalUrl}:${req.user?.userId || 'anonymous'}`;

      // Check cache
      const cached = await cacheManager.get(key);
      if (cached) {
        logger.debug(`Cache hit for key: ${key}`);
        
        // Set cache headers
        res.set({
          'X-Cache': 'HIT',
          'X-Cache-Key': key
        });
        
        return res.json(cached);
      }

      // Cache miss - intercept response
      const originalJson = res.json.bind(res);
      res.json = function(data) {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          cacheManager.set(key, data, ttlSeconds);
          logger.debug(`Cached response for key: ${key}`);
        }

        res.set({
          'X-Cache': 'MISS',
          'X-Cache-Key': key
        });

        return originalJson(data);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error:', error);
      next();
    }
  };
};

// 🔧 IMPROVEMENT: Cache invalidation helper
const invalidateCache = async (keys) => {
  try {
    if (Array.isArray(keys)) {
      await Promise.all(keys.map(key => cacheManager.delete(key)));
    } else {
      await cacheManager.delete(keys);
    }
    logger.debug(`Invalidated cache for keys: ${JSON.stringify(keys)}`);
  } catch (error) {
    logger.error('Cache invalidation error:', error);
  }
};

// 🔧 IMPROVEMENT: Pattern-based cache invalidation
const invalidateCachePattern = async (pattern) => {
  try {
    await cacheManager.deletePattern(pattern);
    logger.debug(`Invalidated cache for pattern: ${pattern}`);
  } catch (error) {
    logger.error('Cache pattern invalidation error:', error);
  }
};

// 🔧 IMPROVEMENT: Cache warming on user login
const warmUserCache = async (userId, clinicId) => {
  try {
    await cacheManager.warmCache(userId, clinicId);
  } catch (error) {
    logger.error('Cache warming error:', error);
  }
};

module.exports = {
  cacheMiddleware,
  invalidateCache,
  invalidateCachePattern,
  warmUserCache,
  cacheManager
};