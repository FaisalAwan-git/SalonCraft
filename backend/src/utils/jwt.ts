import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { JwtPayload } from '../types';

/**
 * Generates an access token (short-lived, 15 minutes by default).
 */
export function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: 'saloncraft',
    audience: 'saloncraft-users',
  } as jwt.SignOptions);
}

/**
 * Generates a refresh token (long-lived, 7 days by default).
 */
export function generateRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    issuer: 'saloncraft',
    audience: 'saloncraft-users',
  } as jwt.SignOptions);
}

/**
 * Verifies and decodes an access token.
 * Throws if invalid or expired.
 */
export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: 'saloncraft',
    audience: 'saloncraft-users',
  }) as JwtPayload;
}

/**
 * Verifies and decodes a refresh token.
 * Throws if invalid or expired.
 */
export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: 'saloncraft',
    audience: 'saloncraft-users',
  }) as JwtPayload;
}

/**
 * Generates both access and refresh token pair.
 */
export function generateTokenPair(payload: JwtPayload): {
  accessToken: string;
  refreshToken: string;
} {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}
