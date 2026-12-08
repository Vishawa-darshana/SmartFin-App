import axios from 'axios';

/**
 * Production Cloud Backend (Vercel)
 * Can be overridden locally via EXPO_PUBLIC_API_URL in mobile/.env
 */
const DEFAULT_CLOUD_API_URL = 'https://smart-fin-app-iota.vercel.app/api';

const normalizeApiBaseUrl = (rawUrl?: string): string => {
  if (!rawUrl || !rawUrl.trim()) {
    return DEFAULT_CLOUD_API_URL;
  }
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const API_BASE_URL = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const rawDetail = error?.response?.data?.detail;
    const message = Array.isArray(rawDetail)
      ? rawDetail
          .map((d: any) => `${d?.loc?.slice(-1)?.[0] ?? 'field'}: ${d?.msg ?? 'invalid value'}`)
          .join('\n')
      : typeof rawDetail === 'string'
      ? rawDetail
      : error?.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
