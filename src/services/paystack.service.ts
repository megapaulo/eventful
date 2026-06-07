import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/env';

const PAYSTACK_BASE = 'https://api.paystack.co';

const headers = () => ({ Authorization: `Bearer ${env.paystack.secretKey}` });

export const initializePayment = async (
  email: string,
  amount: number,
  reference: string,
  metadata: Record<string, unknown>,
  callbackUrl: string,
): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> => {
  const { data } = await axios.post(
    `${PAYSTACK_BASE}/transaction/initialize`,
    { email, amount: Math.round(amount * 100), reference, metadata, callback_url: callbackUrl },
    { headers: headers() },
  );
  if (!data.status) throw { status: 400, message: data.message };
  return {
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code,
    reference: data.data.reference,
  };
};

export const verifyPayment = async (reference: string) => {
  const { data } = await axios.get(`${PAYSTACK_BASE}/transaction/verify/${reference}`, { headers: headers() });
  if (!data.status) throw { status: 400, message: data.message };
  return data.data as {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    customer: { email: string };
    metadata: Record<string, unknown>;
  };
};

export const verifyWebhookSignature = (body: Buffer, signature: string): boolean => {
  const expected = crypto
    .createHmac('sha512', env.paystack.secretKey)
    .update(body)
    .digest('hex');
  return expected === signature;
};
