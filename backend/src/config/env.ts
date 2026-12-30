import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment variable schema validation using Zod.
 * This ensures all required environment variables are present
 * and correctly typed before the server starts.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('5000'),
  API_VERSION: z.string().default('v1'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  BCRYPT_SALT_ROUNDS: z.string().transform(Number).default('12'),

  FRONTEND_URL: z
    .string()
    .default('http://localhost:5173')
    .refine(
      (value) =>
        value
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean)
          .every((u) => {
            try {
              new URL(u);
              return true;
            } catch {
              return false;
            }
          }),
      'FRONTEND_URL must be a valid URL or comma-separated list of valid URLs'
    ),

  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  GEMINI_API_KEY: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform(Number).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),

  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('900000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('100'),
});

type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const details = JSON.stringify(result.error.format());
    console.error('❌ Invalid environment variables:', details);
    if (process.env.VERCEL) {
      throw new Error(`Invalid environment variables: ${details}`);
    }
    process.exit(1);
  }

  return result.data;
}

export const env = validateEnv();
