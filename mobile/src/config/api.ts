// mobile/src/config/api.ts
import { Platform } from 'react-native';

/**
 * URL base para conectar con el backend Django.
 * - Si se define EXPO_PUBLIC_API_URL en un archivo .env, se prioriza.
 * - En Android Emulator, localhost de la PC es 10.0.2.2.
 * - En iOS Simulator / Web, es localhost.
 * - Para dispositivo físico, cambiar a tu IP local (ej. http://192.168.1.50:8000) o ngrok.
 */
const getDevApiBase = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
};

export const API_BASE = process.env.EXPO_PUBLIC_API_URL || getDevApiBase();

export default {
  API_BASE,
};
