// mobile/src/config/api.ts
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Obtiene dinámicamente la IP de la computadora host donde corre Metro Bundler.
 * Cuando se usa Expo Go o un cliente de desarrollo escaneando el código QR,
 * Constants.expoConfig?.hostUri contiene la IP local y puerto (ej. "10.7.122.103:8081").
 */
const getDevHostIp = (): string | null => {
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

const getDevApiBase = () => {
  // 1. Si está definido en el archivo .env (EXPO_PUBLIC_API_URL):
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. Detección automática en Expo Go / red local:
  const hostIp = getDevHostIp();
  if (hostIp) {
    return `http://${hostIp}:8000`;
  }

  // 3. Emulador oficial de Android Studio (loopback 10.0.2.2):
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }

  // 4. Simulador iOS o Web:
  return 'http://localhost:8000';
};

export const API_BASE = getDevApiBase();

console.log('[API_CONFIG] API_BASE configurada en:', API_BASE);

export default {
  API_BASE,
};
