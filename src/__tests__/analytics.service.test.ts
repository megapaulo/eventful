process.env.DATABASE_URL = 'postgresql://x:x@localhost/x';
process.env.REDIS_URL = 'redis://localhost';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_chars_long';
process.env.QR_HMAC_SECRET = 'test_qr_secret_at_least_32_chars_long_ok';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_x';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_x';
process.env.PAYSTACK_WEBHOOK_SECRET = 'webhook_secret';

jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    event: { findMany: jest.fn(), findUnique: jest.fn(), count: jest.fn() },
    ticket: { count: jest.fn(), aggregate: jest.fn(), findMany: jest.fn() },
  },
}));
jest.mock('../config/redis', () => ({
  __esModule: true,
  default: { get: jest.fn().mockResolvedValue(null), setex: jest.fn(), del: jest.fn(), keys: jest.fn().mockResolvedValue([]) },
}));

import prisma from '../config/prisma';
import * as AnalyticsService from '../services/analytics.service';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('AnalyticsService', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getCreatorOverview returns summary', async () => {
    (mockPrisma.event.findMany as jest.Mock).mockResolvedValue([{ id: 'ev-1' }]);
    (mockPrisma.event.count as jest.Mock).mockResolvedValue(1);
    (mockPrisma.ticket.count as jest.Mock).mockResolvedValueOnce(50).mockResolvedValueOnce(30);
    (mockPrisma.ticket.aggregate as jest.Mock).mockResolvedValue({ _sum: { amountPaid: 5000 } });

    const result = await AnalyticsService.getCreatorOverview('creator-1');
    expect(result.totalEvents).toBe(1);
    expect(result.totalTickets).toBe(50);
    expect(result.totalScanned).toBe(30);
    expect(result.totalRevenue).toBe(5000);
  });

  test('getEventAnalytics throws 403 if not creator', async () => {
    (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue({ id: 'ev-1', creatorId: 'other', title: 'E', capacity: 100 });
    await expect(AnalyticsService.getEventAnalytics('ev-1', 'creator-1')).rejects.toMatchObject({ status: 403 });
  });

  test('getEventAnalytics throws 404 if event missing', async () => {
    (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(AnalyticsService.getEventAnalytics('ev-1', 'creator-1')).rejects.toMatchObject({ status: 404 });
  });
});
