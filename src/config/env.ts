export interface AppEnvironmentConfig {
  appName: string;
  version: string;
  apiBaseUrl: string;
  useMockFallback: boolean;
  requestTimeoutMs: number;
  notificationBridgeEndpoint: string;
  defaultSubscriberId: string;
}

const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const ENV: AppEnvironmentConfig = {
  appName: 'Aura Wealth',
  version: '2.4.0',
  apiBaseUrl: metaEnv.VITE_API_BASE_URL || '/api',
  useMockFallback: metaEnv.VITE_USE_MOCK_FALLBACK !== 'false',
  requestTimeoutMs: Number(metaEnv.VITE_API_TIMEOUT_MS || 8000),
  notificationBridgeEndpoint: '/api/notifications',
  defaultSubscriberId: metaEnv.VITE_SUBSCRIBER_ID || 'usr-alex-001',
};
