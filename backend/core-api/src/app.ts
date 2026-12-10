import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { ZodError } from 'zod';
import { corsOrigins, env } from './config/env.js';
import { AppError } from './lib/response.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { ledgerRoutes } from './modules/finance/ledger.routes.js';
import { wealthRoutes } from './modules/wealth/wealth.routes.js';
import { billingRoutes } from './modules/billing/billing.routes.js';
import { aiRoutes } from './modules/ai/ai.routes.js';

export async function buildApp() {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: 'info',
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.headers["x-aura-webhook-token"]',
                'req.body.password',
                'req.body.token',
                'req.body.rawText',
                'req.body.text',
                'req.body.nicNumber',
                'req.body.cdsBrokerAccount',
              ],
              censor: '[REDACTED]',
            },
          },
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (corsOrigins.includes(origin)) return cb(null, true);
      if (
        env.NODE_ENV === 'development' &&
        /^https:\/\/[a-z0-9-]+\.(ngrok-free\.app|ngrok-free\.dev|ngrok\.io|ngrok\.app)$/i.test(
          origin
        )
      ) {
        return cb(null, true);
      }
      return cb(new Error('Origin not allowed by CORS'), false);
    },
    credentials: true,
  });

  await app.register(cookie);

  await app.register(jwt, {
    secret: env.JWT_SECRET,
  });

  await app.register(rateLimit, {
    max: env.NODE_ENV === 'test' ? 1000 : 180,
    timeWindow: '1 minute',
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Aura Wealth Core Finance API (Container #1)',
        description:
          'Private REST API for Aura Wealth personal finance, Sri Lankan bank SMS capture, client-side OCR receipts, Bucket List goals, and strict BFF integration with company-subscription-service.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  app.get('/api/health', async () => ({
    status: 'ok',
    service: 'aura-core-api',
    aiEngineUrl: env.AI_ENGINE_URL,
    subscriptionServiceUrl: env.SUBSCRIPTION_SERVICE_URL,
    subscriptionKeyConfigured: Boolean(env.SUBSCRIPTION_PRODUCT_API_KEY),
    timestamp: new Date().toISOString(),
  }));

  await app.register(authRoutes);
  await app.register(ledgerRoutes);
  await app.register(wealthRoutes);
  await app.register(billingRoutes);
  await app.register(aiRoutes);

  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      request.log.warn({ code: err.code, statusCode: err.statusCode }, err.message);
      return reply.status(err.statusCode).send({
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      });
    }

    if (err instanceof ZodError) {
      return reply.status(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        details: err.flatten(),
      });
    }

    const fastifyErr = err as { statusCode?: number; code?: string; message?: string };
    if (fastifyErr.statusCode && fastifyErr.statusCode < 500) {
      return reply.status(fastifyErr.statusCode).send({
        code: fastifyErr.code ?? 'BAD_REQUEST',
        message: fastifyErr.message ?? 'Request error',
      });
    }

    request.log.error({ err }, 'Unhandled internal server error');
    return reply.status(500).send({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected server error',
    });
  });

  return app;
}
