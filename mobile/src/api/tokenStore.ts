// mobile/src/api/tokenStore.ts
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'aqp_access_token';
const REFRESH_TOKEN_KEY = 'aqp_refresh_token';

let inMemoryAccessToken: string | null = null;
type LogoutListener = () => void;
const logoutListeners: LogoutListener[] = [];

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

/**
 * Inicializa los tokens al arrancar la aplicación móvil desde el almacenamiento seguro.
 */
export async function initTokens(): Promise<{ access: string | null; refresh: string | null }> {
  try {
    const [access, refresh] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    inMemoryAccessToken = access;
    return { access, refresh };
  } catch (error) {
    console.warn('Error leyendo tokens desde SecureStore:', error);
    return { access: null, refresh: null };
  }
}

/**
 * Guarda los tokens de acceso y refresco de forma encriptada en el dispositivo.
 */
export async function saveTokens(access: string, refresh: string): Promise<void> {
  inMemoryAccessToken = access;
  try {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, access),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh),
    ]);
  } catch (error) {
    console.warn('Error guardando tokens en SecureStore:', error);
  }
}

/**
 * Obtiene el refresh token almacenado de forma segura.
 */
export async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.warn('Error obteniendo refresh token:', error);
    return null;
  }
}

/**
 * Actualiza únicamente el refresh token si fue rotado.
 */
export async function setRefreshToken(refresh: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh);
  } catch (error) {
    console.warn('Error guardando refresh token:', error);
  }
}

/**
 * Limpia los tokens en memoria y en el almacenamiento seguro (Logout).
 */
export async function clearTokens(): Promise<void> {
  inMemoryAccessToken = null;
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  } catch (error) {
    console.warn('Error borrando tokens en SecureStore:', error);
  }
  notifyLogout();
}

/**
 * Suscribirse a eventos de cierre de sesión (ej. cuando expira el refresh token).
 */
export function onLoggedOut(listener: LogoutListener): () => void {
  logoutListeners.push(listener);
  return () => {
    const idx = logoutListeners.indexOf(listener);
    if (idx !== -1) logoutListeners.splice(idx, 1);
  };
}

function notifyLogout() {
  logoutListeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.warn('Error en listener de logout:', e);
    }
  });
}
