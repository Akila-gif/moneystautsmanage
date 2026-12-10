import { REST_ENDPOINTS } from './endpoints';
import { httpClient } from './httpClient';

export interface AuthUserDto {
  id: string;
  externalUserId: string;
  email: string;
  fullName: string;
  roleTitle: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  user: AuthUserDto;
}

export const authApi = {
  async login(payload: { email: string; password: string }): Promise<AuthSessionResponse> {
    const res = await httpClient.post<AuthSessionResponse>(
      REST_ENDPOINTS.authLogin,
      { ...payload, platform: 'WEB' },
      { skipAuth: true }
    );
    httpClient.setAccessToken(res.data.accessToken);
    return res.data;
  },

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<AuthSessionResponse> {
    const res = await httpClient.post<AuthSessionResponse>(
      REST_ENDPOINTS.authRegister,
      { ...payload, platform: 'WEB' },
      { skipAuth: true }
    );
    httpClient.setAccessToken(res.data.accessToken);
    return res.data;
  },

  async refresh(): Promise<AuthSessionResponse | null> {
    try {
      const res = await httpClient.post<AuthSessionResponse>(
        REST_ENDPOINTS.authRefresh,
        {},
        { skipAuth: true }
      );
      httpClient.setAccessToken(res.data.accessToken);
      return res.data;
    } catch {
      httpClient.setAccessToken(null);
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await httpClient.post(REST_ENDPOINTS.authLogout, {}, { skipAuth: true });
    } finally {
      httpClient.setAccessToken(null);
    }
  },
};
