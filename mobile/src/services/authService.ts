// mobile/src/services/authService.ts
import api from '../api/axios';
import { saveTokens, clearTokens, getRefreshToken } from '../api/tokenStore';
import { Credentials, Profile, AuthTokens } from '../types';

export async function login(creds: Credentials): Promise<AuthTokens> {
  const res = await api.post('/api/token/', creds);
  const data = res.data as AuthTokens;
  if (data.access && data.refresh) {
    await saveTokens(data.access, data.refresh);
  }
  return data;
}

export async function register(data: FormData | { first_name: string; last_name: string; email: string; password: string }) {
  if (data instanceof FormData) {
    return api.post('/api/usuario/registro/', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }
  return api.post('/api/usuario/registro/', data);
}

export async function logout(): Promise<void> {
  const refresh = await getRefreshToken();
  if (refresh) {
    try {
      await api.post('/api/usuario/logout/', { refresh });
    } catch (e) {
      // Ignorar error del servidor al cerrar sesión
    }
  }
  await clearTokens();
}

export async function getProfile(): Promise<Profile> {
  const res = await api.get('/api/usuario/perfil/');
  return res.data as Profile;
}

export async function updateProfile(data: FormData): Promise<Profile> {
  const res = await api.patch('/api/usuario/perfil/', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data as Profile;
}

export async function getMyReports(page = 1, pageSize = 10) {
  const res = await api.get('/api/foro/reportes/me/', { params: { page, page_size: pageSize } });
  const data = res.data;
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
}

export async function getNotifications(page = 1, pageSize = 10, unreadOnly = false) {
  const params: any = { page, page_size: pageSize };
  if (unreadOnly) params.leida = false;
  const res = await api.get('/api/foro/notificaciones/', { params });
  const data = res.data;
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
}

export async function markNotificationRead(id: number) {
  const res = await api.patch(`/api/foro/notificaciones/${id}/`, { leida: true });
  return res.data;
}

export async function markAllNotificationsRead() {
  const res = await api.post('/api/foro/notificaciones/mark_all_read/');
  return res.data as { marked: number };
}

export async function getMyAuthoredIncidencias(page = 1, pageSize = 20) {
  const res = await api.get('/api/foro/incidencias/mine/', { params: { page, page_size: pageSize } });
  const data = res.data;
  if (Array.isArray(data)) return { count: data.length, next: null, previous: null, results: data };
  return data;
}

export async function getMySupportedIncidencias(page = 1, pageSize = 50) {
  const res = await api.get('/api/foro/reportes/me/', { params: { page, page_size: pageSize } });
  const data = res.data;
  const list = Array.isArray(data) ? data : (data.results ?? data);
  const incidencias = (list || []).map((r: any) => r.incidencia).filter(Boolean);
  return { count: incidencias.length, next: null, previous: null, results: incidencias };
}

export default {
  login,
  register,
  logout,
  getProfile,
  updateProfile,
  getMyReports,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getMyAuthoredIncidencias,
  getMySupportedIncidencias,
};
