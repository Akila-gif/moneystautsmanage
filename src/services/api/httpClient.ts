import { ENV } from '../../config/env';
import type { ApiError, ApiResponse, HttpMethod, RequestConfig } from '../../types/api';

type TokenProvider = () => string | null;
type RefreshHandler = () => Promise<string | null>;

export class HttpClient {
  private baseUrl: string;
  private defaultTimeoutMs: number;
  // Access token stays strictly in JS memory (never localStorage) for XSS safety;
  // refresh token lives in an HttpOnly SameSite cookie managed by aura-core-api.
  private memoryAccessToken: string | null = null;
  private getToken: TokenProvider;
  private onUnauthorizedRefresh: RefreshHandler | null = null;

  constructor(baseUrl = ENV.apiBaseUrl, timeoutMs = ENV.requestTimeoutMs) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.defaultTimeoutMs = timeoutMs;
    this.getToken = () => this.memoryAccessToken;
  }

  public setAccessToken(token: string | null): void {
    this.memoryAccessToken = token;
  }

  public getAccessToken(): string | null {
    return this.memoryAccessToken;
  }

  public setRefreshHandler(handler: RefreshHandler | null): void {
    this.onUnauthorizedRefresh = handler;
  }

  public setBaseUrl(nextBaseUrl: string): void {
    this.baseUrl = nextBaseUrl.replace(/\/+$/, '');
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setTokenProvider(provider: TokenProvider): void {
    this.getToken = provider;
  }

  private buildUrl(path: string, params?: RequestConfig['params']): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const full = path.startsWith('http') ? path : `${this.baseUrl}${cleanPath}`;
    if (!params) return full;

    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return qs ? `${full}${full.includes('?') ? '&' : '?'}${qs}` : full;
  }

  public async request<TResponse, TBody = unknown>(
    method: HttpMethod,
    path: string,
    body?: TBody,
    config: RequestConfig = {},
    allowRefreshRetry = true
  ): Promise<ApiResponse<TResponse>> {
    const started = performance.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.timeoutMs ?? this.defaultTimeoutMs
    );

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...config.headers,
    };

    if (!config.skipAuth) {
      const token = this.getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    try {
      const res = await fetch(this.buildUrl(path, config.params), {
        method,
        headers,
        credentials: 'include',
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: config.signal ?? controller.signal,
      });

      // Automatic single refresh retry when access JWT expires
      if (
        res.status === 401 &&
        allowRefreshRetry &&
        !config.skipAuth &&
        this.onUnauthorizedRefresh &&
        !path.includes('/auth/refresh') &&
        !path.includes('/auth/login')
      ) {
        const refreshedToken = await this.onUnauthorizedRefresh();
        if (refreshedToken) {
          this.setAccessToken(refreshedToken);
          return this.request<TResponse, TBody>(method, path, body, config, false);
        }
      }

      const latencyMs = Math.round(performance.now() - started);
      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await res.json() : await res.text();

      if (!res.ok) {
        const err: ApiError = {
          status: res.status,
          code:
            typeof payload === 'object' && payload && 'code' in payload
              ? String(payload.code)
              : `HTTP_${res.status}`,
          message:
            typeof payload === 'object' && payload && 'message' in payload
              ? String(payload.message)
              : `REST request failed with status ${res.status}`,
        };
        throw err;
      }

      const unwrapped =
        typeof payload === 'object' && payload !== null && 'data' in payload
          ? (payload.data as TResponse)
          : (payload as TResponse);

      return {
        data: unwrapped,
        meta: {
          timestamp: new Date().toISOString(),
          latencyMs,
          source: 'rest-api',
        },
      };
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') {
        throw {
          status: 408,
          code: 'REQUEST_TIMEOUT',
          message: `Request to ${path} timed out after ${config.timeoutMs ?? this.defaultTimeoutMs}ms`,
        } satisfies ApiError;
      }
      if (typeof error === 'object' && error !== null && 'status' in error) {
        throw error;
      }
      throw {
        status: 0,
        code: 'NETWORK_UNREACHABLE',
        message: error instanceof Error ? error.message : 'REST API server unreachable',
      } satisfies ApiError;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public get<TResponse>(path: string, config?: RequestConfig): Promise<ApiResponse<TResponse>> {
    return this.request<TResponse>('GET', path, undefined, config);
  }

  public post<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    config?: RequestConfig
  ): Promise<ApiResponse<TResponse>> {
    return this.request<TResponse, TBody>('POST', path, body, config);
  }

  public put<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    config?: RequestConfig
  ): Promise<ApiResponse<TResponse>> {
    return this.request<TResponse, TBody>('PUT', path, body, config);
  }

  public patch<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    config?: RequestConfig
  ): Promise<ApiResponse<TResponse>> {
    return this.request<TResponse, TBody>('PATCH', path, body, config);
  }

  public delete<TResponse>(path: string, config?: RequestConfig): Promise<ApiResponse<TResponse>> {
    return this.request<TResponse>('DELETE', path, undefined, config);
  }
}

export const httpClient = new HttpClient();
