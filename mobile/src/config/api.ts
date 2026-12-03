// mobile/src/config/api.ts
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Obtiene dinámicamente la IP de la computadora host donde corre Metro Bundler.
 * Cuando se usa Expo Go o un cliente de desarrollo escaneando el código QR,
 * Constants.expoConfig?.hostUri contiene la IP local actual y puerto (ej. "10.7.122.138:8081").
 */
export const getDevHostIp = (): string | null => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri && typeof hostUri === 'string') {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return ip;
    }
  }
  return null;
};

/**
 * Calcula la URL base del backend.
 * Prioriza la IP de Metro en desarrollo para tolerar cambios automáticos de IP por DHCP en Wi-Fi.
 */
export const getApiBase = (): string => {
  // 1. Detección automática en Expo Go / desarrollo:
  // Si Metro está activo, usamos siempre la IP desde donde el teléfono cargó el bundle.
  const hostIp = getDevHostIp();
  if (hostIp) {
    return `http://${hostIp}:8000`;
  }

  // 2. Si no hay host de Metro (ej. standalone APK compilado):
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 3. Emulador oficial de Android Studio (loopback 10.0.2.2):
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }

  // 4. Simulador iOS o Web:
  return 'http://localhost:8000';
};

export const API_BASE = getApiBase();

console.log('[API_CONFIG] API_BASE configurada en:', API_BASE);

export default {
  API_BASE,
  getApiBase,
  getDevHostIp,
};
