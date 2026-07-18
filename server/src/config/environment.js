import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().default('cookie_secret_key_12345'),
  CORS_ORIGIN: z.string().default('http://localhost:3000')
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment variables:', _env.error.format());
  process.exit(1);
}

export const config = {
  app: {
    port: parseInt(_env.data.PORT, 10),
    env: _env.data.NODE_ENV,
    corsOrigin: _env.data.CORS_ORIGIN,
    cookieSecret: _env.data.COOKIE_SECRET
  },
  db: {
    url: _env.data.DATABASE_URL
  },
  jwt: {
    secret: _env.data.JWT_SECRET,
    expiresIn: _env.data.JWT_EXPIRES_IN,
    refreshSecret: _env.data.JWT_REFRESH_SECRET,
    refreshExpiresIn: _env.data.JWT_REFRESH_EXPIRES_IN
  }
};
