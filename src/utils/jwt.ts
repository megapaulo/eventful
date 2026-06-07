import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthPayload } from '../types';

export const signAccessToken = (payload: AuthPayload): string =>
  jwt.sign(payload, env.jwtAccessSecret, { expiresIn: '15m' });

export const signRefreshToken = (payload: AuthPayload): string =>
  jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: '7d' });

export const verifyAccessToken = (token: string): AuthPayload =>
  jwt.verify(token, env.jwtAccessSecret) as AuthPayload;

export const verifyRefreshToken = (token: string): AuthPayload =>
  jwt.verify(token, env.jwtRefreshSecret) as AuthPayload;
