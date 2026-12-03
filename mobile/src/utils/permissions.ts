// mobile/src/utils/permissions.ts
import { Alert, Linking } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

/**
 * Solicita permisos de Geolocalización (GPS) de manera amigable.
 * Si el usuario denegó permanentemente, ofrece un acceso directo a los Ajustes del sistema.
 */
export async function requestLocationPermission(): Promise<boolean> {
  try {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.granted) {
      return true;
    }

    if (!current.canAskAgain) {
      Alert.alert(
        'Permiso de Ubicación requerido',
        'Para detectar tu posición satelital y situar los reportes en el mapa de Arequipa, habilita el permiso de ubicación en los Ajustes de la aplicación.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir Ajustes', onPress: () => Linking.openSettings() },
        ]
      );
      return false;
    }

    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested.granted) {
      return true;
    }

    Alert.alert(
      'Ubicación no disponible',
      'No podremos detectar tu posición automáticamente, pero puedes seleccionar el punto en el mapa de forma manual.'
    );
    return false;
  } catch (error) {
    console.warn('Error solicitando permiso de ubicación:', error);
    return false;
  }
}

/**
 * Solicita permisos para la Cámara de fotos de forma amigable.
 */
export async function requestCameraPermission(): Promise<boolean> {
  try {
    const current = await ImagePicker.getCameraPermissionsAsync();
    if (current.granted) {
      return true;
    }

    if (!current.canAskAgain) {
      Alert.alert(
        'Permiso de Cámara requerido',
        'Para tomar fotos de los incidentes en tiempo real, activa el permiso de cámara en los Ajustes del teléfono.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir Ajustes', onPress: () => Linking.openSettings() },
        ]
      );
      return false;
    }

    const requested = await ImagePicker.requestCameraPermissionsAsync();
    return requested.granted;
  } catch (error) {
    console.warn('Error solicitando permiso de cámara:', error);
    return false;
  }
}

/**
 * Solicita permisos para acceder a la Galería multimedia de forma amigable.
 */
export async function requestMediaLibraryPermission(): Promise<boolean> {
  try {
    const current = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (current.granted) {
      return true;
    }

    if (!current.canAskAgain) {
      Alert.alert(
        'Permiso de Galería requerido',
        'Para adjuntar fotos de evidencia o cambiar tu foto de perfil, concede acceso a tus fotos en los Ajustes de la aplicación.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir Ajustes', onPress: () => Linking.openSettings() },
        ]
      );
      return false;
    }

    const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return requested.granted;
  } catch (error) {
    console.warn('Error solicitando permiso de galería:', error);
    return false;
  }
}

export default {
  requestLocationPermission,
  requestCameraPermission,
  requestMediaLibraryPermission,
};
