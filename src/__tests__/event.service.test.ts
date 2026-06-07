process.env.DATABASE_URL = 'postgresql://x:x@localhost/x';
process.env.REDIS_URL = 'redis://localhost';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_chars_long';
process.env.QR_HMAC_SECRET = 'test_qr_secret_at_least_32_chars_long_ok';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_x';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_x';
process.env.PAYSTACK_WEBHOOK_SECRET = 'webhook_secret';
process.env.APP_URL = 'http://localhost:3000';

jest.mock('../config/prisma', () => ({ __esModule: true, default: { event: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), count: jest.fn(), update: jest.fn(), delete: jest.fn() }, ticket: { count: jest.fn(), findMany: jest.fn() } } }));
jest.mock('../config/redis', () => ({ __esModule: true, default: { get: jest.fn().mockResolvedValue(null), setex: jest.fn(), del: jest.fn(), keys: jest.fn().mockResolvedValue([]) } }));
jest.mock('../services/notification.service', () => ({ notifyEventAttendees: jest.fn() }));

import prisma from '../config/prisma';
import * as EventService from '../services/event.service';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

const fakeEvent = {
  id: 'ev-1', title: 'Test Event', slug: 'test-event-abc123', description: 'desc', location: 'Lagos',
  venue: null, startDate: new Date('2026-08-01'), endDate: new Date('2026-08-02'), imageUrl: null,
  price: 0, capacity: 100, status: 'PUBLISHED' as const, category: null, tags: [], creatorId: 'creator-1',
  createdAt: new Date(), updatedAt: new Date(),
};

describe('EventService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('createEvent', () => {
    test('creates event and returns it', async () => {
      (mockPrisma.event.create as jest.Mock).mockResolvedValue(fakeEvent);
      const result = await EventService.createEvent('creator-1', {
        title: 'Test Event', description: 'desc', location: 'Lagos',
        startDate: new Date('2026-08-01'), endDate: new Date('2026-08-02'), capacity: 100,
      });
      expect(result.title).toBe('Test Event');
    });
  });

  describe('getShareLinks', () => {
    test('returns all social links', () => {
      const links = EventService.getShareLinks('my-event-slug');
      expect(links.twitter).toContain('twitter.com');
      expect(links.facebook).toContain('facebook.com');
      expect(links.whatsapp).toContain('whatsapp');
      expect(links.linkedin).toContain('linkedin.com');
      expect(links.eventUrl).toContain('my-event-slug');
    });
  });

  describe('updateEvent', () => {
    test('throws 404 if event not found', async () => {
      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(EventService.updateEvent('ev-1', 'creator-1', { title: 'New' })).rejects.toMatchObject({ status: 404 });
    });

    test('throws 403 if not creator', async () => {
      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue({ ...fakeEvent, creatorId: 'other' });
      await expect(EventService.updateEvent('ev-1', 'creator-1', { title: 'New' })).rejects.toMatchObject({ status: 403 });
    });
  });
});
