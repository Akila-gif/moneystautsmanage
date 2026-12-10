import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In-memory store for cross-device (PC <-> iPhone) live bank notification testing
const liveNotifications: Array<{
  id: string;
  rawText: string;
  source: string;
  receivedAt: string;
}> = [
  {
    id: 'init-1',
    rawText: 'BANK ALERT: Your Credit Card ending 4821 was charged USD 34.50 at STARBUCKS RESERVE on 07-Nov-2026 18:10.',
    source: 'Bank SMS / Push Gateway',
    receivedAt: new Date().toISOString(),
  },
];

export default defineConfig(({ mode }) => {
  // Server-side-only env (non-VITE_ vars are NEVER bundled into client browser code)
  const serverEnv = loadEnv(mode, process.cwd(), '');

  return {
  plugins: [
    react(),
    {
      name: 'live-notification-bridge',
      configureServer(server) {
        server.middlewares.use('/api/v1/billing', (req, res) => {
          // Local Dev Server-Side BFF Bridge (mirrors aura-core-api <-> company-subscription-service).
          // Security: X-Product-Api-Key lives ONLY on the server side (.env) and is NEVER shipped to browser JS.
          const subscriptionServiceUrl =
            serverEnv.SUBSCRIPTION_SERVICE_URL || 'http://127.0.0.1:4100';
          const serverProductApiKey = serverEnv.SUBSCRIPTION_PRODUCT_API_KEY || '';

          const reqUrl = new URL(req.url || '/', 'http://localhost');
          const subPath = reqUrl.pathname;
          const subscriberId = String(req.headers['x-dev-subscriber-id'] || 'usr-alex-001');

          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const parsed = body ? JSON.parse(body) : {};
              let targetPath = '';
              let targetMethod = req.method || 'GET';
              let forwardBody: Record<string, unknown> | undefined;

              if (subPath === '/packages' && targetMethod === 'GET') {
                targetPath = '/v1/products/current/packages';
              } else if (subPath === '/entitlements' && targetMethod === 'GET') {
                targetPath = `/v1/entitlements/${encodeURIComponent(subscriberId)}`;
              } else if (subPath === '/checkout' && targetMethod === 'POST') {
                targetPath = '/v1/subscriptions/checkout';
                forwardBody = { ...parsed, externalUserId: subscriberId };
              } else if (subPath === '/cancel' && targetMethod === 'POST') {
                targetPath = `/v1/subscriptions/${encodeURIComponent(subscriberId)}/cancel`;
                forwardBody = {};
              } else if (subPath === '/usage/consume' && targetMethod === 'POST') {
                targetPath = '/v1/usage/consume';
                forwardBody = { ...parsed, externalUserId: subscriberId };
              } else {
                res.statusCode = 404;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ code: 'NOT_FOUND', message: 'Unknown billing BFF route' }));
                return;
              }

              const headers: Record<string, string> = {
                Accept: 'application/json',
                'X-Product-Api-Key': serverProductApiKey,
              };
              if (forwardBody !== undefined) headers['Content-Type'] = 'application/json';
              if (req.headers['idempotency-key']) {
                headers['Idempotency-Key'] = String(req.headers['idempotency-key']);
              }

              const upstream = await fetch(`${subscriptionServiceUrl}${targetPath}`, {
                method: targetMethod,
                headers,
                body: forwardBody !== undefined ? JSON.stringify(forwardBody) : undefined,
              });
              const text = await upstream.text();
              res.statusCode = upstream.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(text);
            } catch (err) {
              res.statusCode = 503;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  code: 'BILLING_SERVICE_UNAVAILABLE',
                  message:
                    err instanceof Error ? err.message : 'Subscription service unreachable',
                })
              );
            }
          });
        });

        server.middlewares.use('/api/notifications', (req, res) => {
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

          if (req.method === 'OPTIONS') {
            res.statusCode = 204;
            res.end();
            return;
          }

          if (req.method === 'GET') {
            const url = new URL(req.url || '/', 'http://localhost');
            const quickAlert = url.searchParams.get('text');
            if (quickAlert) {
              const item = {
                id: 'notif-' + Date.now(),
                rawText: quickAlert,
                source: url.searchParams.get('source') || 'iPhone Shortcut / URL Webhook',
                receivedAt: new Date().toISOString(),
              };
              liveNotifications.unshift(item);
            }
            res.end(JSON.stringify({ notifications: liveNotifications.slice(0, 25) }));
            return;
          }

          if (req.method === 'POST') {
            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });
            req.on('end', () => {
              try {
                const data = JSON.parse(body || '{}');
                const item = {
                  id: 'notif-' + Date.now(),
                  rawText: data.rawText || data.text || 'Card *4821 charged USD 45.00 at APPLE STORE on 07-Nov-2026',
                  source: data.source || 'iPhone / Bank Notification Bridge',
                  receivedAt: new Date().toISOString(),
                };
                liveNotifications.unshift(item);
                res.end(JSON.stringify({ ok: true, item, notifications: liveNotifications.slice(0, 25) }));
              } catch {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
              }
            });
            return;
          }

          res.end(JSON.stringify({ notifications: liveNotifications }));
        });
      },
    },
  ],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'icons-vendor': ['lucide-react'],
          'ocr-vendor': ['tesseract.js'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io', '.ngrok.app'],
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io', '.ngrok.app'],
  },
};
});
