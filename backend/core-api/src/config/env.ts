import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().default('file:./aura_dev.db'),
  JWT_SECRET: z
    .string()
    .min(16)
    .default('aura-core-api-jwt-secret-dev-change-in-production-64chars-918273'),
  ENCRYPTION_KEY: z
    .string()
    .length(64)
    .default('abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4000'),
  SUBSCRIPTION_SERVICE_URL: z.string().default('http://127.0.0.1:4100'),
  SUBSCRIPTION_PRODUCT_API_KEY: z.string().default(''),
  SUBSCRIPTION_WEBHOOK_SECRET: z.string().default(''),
  AI_ENGINE_URL: z.string().default('http://127.0.0.1:8000'),
  AI_ENGINE_INTERNAL_KEY: z.string().default('aura_ai_internal_2026_secret_key'),
});

export const env = envSchema.parse(process.env);
export const corsOrigins = env.CORS_ORIGINS.split(',')
  .map((s) => s.trim())
  .filter(Boolean);
