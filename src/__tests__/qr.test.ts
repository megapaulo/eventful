process.env.DATABASE_URL = 'postgresql://x:x@localhost/x';
process.env.REDIS_URL = 'redis://localhost';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_chars_long';
process.env.QR_HMAC_SECRET = 'test_qr_secret_at_least_32_chars_long_ok';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_x';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_x';
process.env.PAYSTACK_WEBHOOK_SECRET = 'webhook_secret';

import { generateQRCode, verifyQRPayload } from '../services/qr.service';

const payload = { ticketId: 'ticket-1', eventId: 'event-1', userId: 'user-1', issuedAt: Date.now() };

describe('QR service', () => {
  test('generateQRCode returns qrCode and qrPayload', async () => {
    const result = await generateQRCode(payload);
    expect(result.qrCode).toMatch(/^data:image\/png;base64,/);
    expect(typeof result.qrPayload).toBe('string');
  });

  test('verifyQRPayload returns original payload', async () => {
    const { qrPayload } = await generateQRCode(payload);
    const verified = verifyQRPayload(qrPayload);
    expect(verified).not.toBeNull();
    expect(verified!.ticketId).toBe(payload.ticketId);
    expect(verified!.eventId).toBe(payload.eventId);
    expect(verified!.userId).toBe(payload.userId);
  });

  test('verifyQRPayload returns null for tampered payload', async () => {
    const { qrPayload } = await generateQRCode(payload);
    const decoded = JSON.parse(Buffer.from(qrPayload, 'base64').toString());
    decoded.ticketId = 'tampered';
    const tampered = Buffer.from(JSON.stringify(decoded)).toString('base64');
    expect(verifyQRPayload(tampered)).toBeNull();
  });

  test('verifyQRPayload returns null for garbage input', () => {
    expect(verifyQRPayload('not-a-valid-payload')).toBeNull();
  });
});
