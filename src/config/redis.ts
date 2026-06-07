import Redis from 'ioredis';
import { env } from './env';

const redis = new Redis(env.redisUrl, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true,
});

redis.on('error', (err) => {
  console.error('[Redis] error:', err.message);
});

export default redis;
