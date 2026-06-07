import './config/env';
import app from './app';
import { env } from './config/env';
import redis from './config/redis';
import prisma from './config/prisma';
import { startReminderJob } from './jobs/reminder.job';

const start = async () => {
  await redis.connect();
  console.log('[Redis] Connected');

  await prisma.$connect();
  console.log('[Prisma] Connected');

  startReminderJob();

  app.listen(env.port, () => {
    console.log(`[Server] Running on http://localhost:${env.port}`);
    console.log(`[Docs] http://localhost:${env.port}/api/docs`);
  });
};

start().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
