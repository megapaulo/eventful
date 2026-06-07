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
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      deleteMany: jest.fn(),
      update: jest.fn(),
    },
  },
}));

import prisma from '../config/prisma';
import * as AuthService from '../services/auth.service';
import bcrypt from 'bcryptjs';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('AuthService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('register', () => {
    test('throws 409 if email exists', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({ id: '1', email: 'test@test.com' });
      await expect(AuthService.register('test@test.com', 'pass12345', 'Test', 'EVENTEE')).rejects.toMatchObject({ status: 409 });
    });

    test('creates user if email does not exist', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (mockPrisma.user.create as jest.Mock).mockResolvedValue({ id: '1', email: 'test@test.com', name: 'Test', role: 'EVENTEE', password: 'hashed', createdAt: new Date(), updatedAt: new Date(), avatar: null, phone: null });
      const user = await AuthService.register('test@test.com', 'pass12345', 'Test', 'EVENTEE');
      expect(user.email).toBe('test@test.com');
      expect((user as { password?: string }).password).toBeUndefined();
    });
  });

  describe('login', () => {
    test('throws 401 if user not found', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(AuthService.login('no@test.com', 'pass')).rejects.toMatchObject({ status: 401 });
    });

    test('throws 401 if password wrong', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({ id: '1', email: 'test@test.com', password: await bcrypt.hash('correct', 12), role: 'EVENTEE', name: 'T', createdAt: new Date(), updatedAt: new Date(), avatar: null, phone: null });
      await expect(AuthService.login('test@test.com', 'wrong')).rejects.toMatchObject({ status: 401 });
    });

    test('returns tokens on success', async () => {
      const hash = await bcrypt.hash('pass12345', 12);
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({ id: '1', email: 'test@test.com', password: hash, role: 'EVENTEE', name: 'T', createdAt: new Date(), updatedAt: new Date(), avatar: null, phone: null });
      (mockPrisma.refreshToken.create as jest.Mock).mockResolvedValue({});
      const result = await AuthService.login('test@test.com', 'pass12345');
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
    });
  });
});
