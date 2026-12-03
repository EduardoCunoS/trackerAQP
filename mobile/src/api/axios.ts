// mobile/src/api/axios.ts
import axios, { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { API_BASE, getApiBase } from '../config/api';
import {
  getAccessToken,
  setAccessToken,
  getRefreshToken,
  setRefreshToken,
  clearTokens,
} from './tokenStore';

export { API_BASE };

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Interceptor de Petición: sincronizar IP base y adjuntar Bearer token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.baseURL = getApiBase();
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Lógica de Refresco Automático de Tokens
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
  config: InternalAxiosRequestConfig;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      if (token && prom.config.headers) {
        prom.config.headers.Authorization = `Bearer ${token}`;
      }
      prom.resolve(prom.config);
    }
  });
  failedQueue = [];
};

// Interceptor de Respuesta: capturar 401 y renovar sesión
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (!originalRequest) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject, config: originalRequest });
        }).then((cfg) => api(cfg as InternalAxiosRequestConfig));
      }

      isRefreshing = true;

      try {
        const refresh = await getRefreshToken();
        if (!refresh) {
          throw new Error('No refresh token disponible en SecureStore');
        }

        // Usar instancia limpia para evitar bucles de interceptor
        const plainAxios = axios.create({
          baseURL: getApiBase(),
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000,
        });

        const refreshResponse = await plainAxios.post('/api/token/refresh/', { refresh });
        const newAccess = refreshResponse.data.access as string;
        const newRefresh = refreshResponse.data.refresh as string | undefined;

        setAccessToken(newAccess);
        if (newRefresh) {
          await setRefreshToken(newRefresh);
        }

        processQueue(null, newAccess);
        isRefreshing = false;

        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        isRefreshing = false;
        await clearTokens();
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
