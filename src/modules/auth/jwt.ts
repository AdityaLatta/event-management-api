import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';

export interface JwtPayload {
  sub: string;
  role: string;
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshTokenHash: string;
  accessExpiresIn: string;
  refreshExpiresAt: Date;
}

export function generateTokenPair(payload: JwtPayload): TokenPair {
  const accessToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
  });

  const refreshToken = crypto.randomBytes(32).toString('hex');
  const refreshTokenHash = hashToken(refreshToken);

  // Parse refresh expiry string to get ms
  const refreshMs = parseDuration(env.JWT_REFRESH_EXPIRY);
  const refreshExpiresAt = new Date(Date.now() + refreshMs);

  return {
    accessToken,
    refreshToken,
    refreshTokenHash,
    accessExpiresIn: env.JWT_ACCESS_EXPIRY,
    refreshExpiresAt,
  };
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload & JwtPayload;
    return { sub: decoded.sub, role: decoded.role, email: decoded.email };
  } catch {
    throw AppError.unauthorized('Invalid or expired access token');
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) throw new Error(`Invalid duration format: ${duration}`);

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * multipliers[unit];
}
