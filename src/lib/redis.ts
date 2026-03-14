import Redis from 'ioredis';

// Global variable to maintain cache across hot reloads in dev
const globalForRedis = global as unknown as { redis: any };

class MockRedis {
  private store = new Map<string, string>();

  constructor() {
    console.log('⚠️  Redis unavailable or not configured. Using in-memory cache.');
  }

  async get(key: string): Promise<string | null> {
    return this.store.get(key) || null;
  }

  // Use _args to suppress unused variable warning
  async set(key: string, value: string): Promise<string> {
    this.store.set(key, value);
    return 'OK';
  }

  async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }

  async quit(): Promise<string> {
    this.store.clear();
    return 'OK';
  }
  
  // Add dummies for other methods if needed
  on() {}
}

const createRedisClient = () => {
  // If we have a remote Redis URL (not localhost), try to use it
  const redisUrl = process.env.REDIS_URL;
  
  if (redisUrl && !redisUrl.includes('localhost') && !redisUrl.includes('127.0.0.1')) {
    const client = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        lazyConnect: true, // Don't connect immediately
        retryStrategy: (times) => {
            if (times > 3) {
                return null; // Stop retrying
            }
            return Math.min(times * 50, 2000);
        }
    });
    
    client.on('error', (err) => {
        console.warn('Redis error:', err.message);
    });
    
    return client;
  }

  // Default to mock for localhost/missing config to avoid crashes
  return new MockRedis();
};

// Force re-creation if we are in dev and the previous one might be broken
// or if we switched strategies. 
// For safety in this specific debugging session, let's ignore the global cache 
// if it's causing issues, or ensure it's valid.
// But to stop the flood of errors from an EXISTING broken global instance, 
// we might need to try to quit it.

if (process.env.NODE_ENV !== 'production' && globalForRedis.redis) {
    // If the existing instance is a real Redis client (has 'disconnect' method), try to silence it
    if (typeof globalForRedis.redis.disconnect === 'function') {
        try {
            globalForRedis.redis.disconnect();
        } catch {
            // ignore
        }
    }
}

export const redis = createRedisClient();

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis;
