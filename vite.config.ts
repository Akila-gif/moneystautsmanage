import { defineConfig } from 'vite';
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

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'live-notification-bridge',
      configureServer(server) {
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
});
