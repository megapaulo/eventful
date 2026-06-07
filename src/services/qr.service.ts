import QRCode from 'qrcode';
import crypto from 'crypto';
import { env } from '../config/env';

export interface QRPayload {
  ticketId: string;
  eventId: string;
  userId: string;
  issuedAt: number;
}

const sign = (payload: QRPayload): string => {
  const data = JSON.stringify(payload);
  const sig = crypto.createHmac('sha256', env.qrHmacSecret).update(data).digest('hex');
  return Buffer.from(JSON.stringify({ ...payload, sig })).toString('base64');
};

export const verifyQRPayload = (encoded: string): QRPayload | null => {
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    const { sig, ...payload } = decoded as QRPayload & { sig: string };
    const expected = crypto
      .createHmac('sha256', env.qrHmacSecret)
      .update(JSON.stringify(payload))
      .digest('hex');
    return sig === expected ? payload : null;
  } catch {
    return null;
  }
};

export const generateQRCode = async (payload: QRPayload): Promise<{ qrCode: string; qrPayload: string }> => {
  const encoded = sign(payload);
  const qrCode = await QRCode.toDataURL(encoded, { errorCorrectionLevel: 'H' });
  return { qrCode, qrPayload: encoded };
};
