import bcrypt from 'bcryptjs';
import { env } from '../config/env';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

export async function comparePassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export function validatePasswordStrength(password: string): string[] {
  const errors: string[] = [];
  if (password.length < 8)      errors.push('Password must be at least 8 characters');
  if (!/[A-Z]/.test(password))  errors.push('Password must contain at least one uppercase letter');
  if (!/[a-z]/.test(password))  errors.push('Password must contain at least one lowercase letter');
  if (!/[0-9]/.test(password))  errors.push('Password must contain at least one number');
  return errors;
}
