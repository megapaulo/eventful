import { Request, Response } from 'express';
import * as AuthService from '../services/auth.service';
import { ok, created, serverError } from '../utils/response';
import { AuthRequest } from '../types';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await AuthService.register(req.body.email, req.body.password, req.body.name, req.body.role);
    created(res, user, 'Registration successful');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = await AuthService.login(req.body.email, req.body.password);
    ok(res, data, 'Login successful');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = await AuthService.refreshAccessToken(req.body.refreshToken);
    ok(res, data);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    await AuthService.logout(req.body.refreshToken);
    ok(res, null, 'Logged out successfully');
  } catch { serverError(res); }
};

export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await AuthService.changePassword(req.user!.sub, req.body.oldPassword, req.body.newPassword);
    ok(res, null, 'Password changed successfully');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await AuthService.getProfile(req.user!.sub);
    ok(res, user);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await AuthService.updateProfile(req.user!.sub, req.body);
    ok(res, user, 'Profile updated');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
