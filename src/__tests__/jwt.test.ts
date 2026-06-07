process.env.DATABASE_URL = 'postgresql://x:x@localhost/x';
process.env.REDIS_URL = 'redis://localhost';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_chars_long';
process.env.QR_HMAC_SECRET = 'test_qr_secret_at_least_32_chars_long_ok';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_x';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_x';
process.env.PAYSTACK_WEBHOOK_SECRET = 'webhook_secret';

import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from '../utils/jwt';

const payload = { sub: 'user-123', email: 'test@example.com', role: 'EVENTEE' as const };

describe('JWT utils', () => {
  test('signAccessToken returns a string', () => {
    const token = signAccessToken(payload);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  test('verifyAccessToken returns correct payload', () => {
    const token = signAccessToken(payload);
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
  });

  test('signRefreshToken returns a string', () => {
    const token = signRefreshToken(payload);
    expect(typeof token).toBe('string');
  });

  test('verifyRefreshToken returns correct payload', () => {
    const token = signRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.sub).toBe(payload.sub);
  });

  test('verifyAccessToken throws on invalid token', () => {
    expect(() => verifyAccessToken('invalid.token.here')).toThrow();
  });
});
