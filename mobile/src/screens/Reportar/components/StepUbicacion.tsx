// mobile/src/screens/Reportar/components/StepUbicacion.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import {
  MapPin,
  Crosshair,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react-native';

interface StepUbicacionProps {
  initialData: {
    latitud?: number | null;
    longitud?: number | null;
    direccion?: string;
  };
  distritoNombre?: string;
  onBack: () => void;
  onNext: (data: { latitud: number; longitud: number; direccion: string }) => void;
}

const AREQUIPA_CENTER = {
  latitude: -16.40904,
  longitude: -71.53745,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

export const StepUbicacion: React.FC<StepUbicacionProps> = ({
  initialData,
  distritoNombre,
  onBack,
  onNext,
}) => {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: initialData.latitud || AREQUIPA_CENTER.latitude,
    longitude: initialData.longitud || AREQUIPA_CENTER.longitude,
  });
  const [direccion, setDireccion] = useState(initialData.direccion || '');
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    // Si no hay coordenadas previas, intentar obtener la ubicación actual al entrar
    if (!initialData.latitud) {
      obtenerUbicacionActual();
    }
  }, []);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      setGeocoding(true);
      const res = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (res && res.length > 0) {
        const item = res[0];
        const street = item.street || item.name || '';
        const district = item.district || item.subregion || distritoNombre || '';
        const full = [street, district, 'Arequipa'].filter(Boolean).join(', ');
        setDireccion(full || `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
      } else {
        setDireccion(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
      }
    } catch (e) {
      setDireccion(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
    } finally {
      setGeocoding(false);
    }
  };

  const obtenerUbicacionActual = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso de GPS denegado',
          'Puedes tocar el mapa para indicar manualmente la ubicación del incidente.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const newCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setCoords(newCoords);
      mapRef.current?.animateToRegion(
        {
          ...newCoords,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        500
      );

      await reverseGeocode(newCoords.latitude, newCoords.longitude);
    } catch (error) {
      console.warn('Error obteniendo GPS:', error);
    } finally {
      setLocating(false);
    }
  };

  const handleMapPress = async (e: any) => {
    const newCoords = e.nativeEvent.coordinate;
    setCoords(newCoords);
    await reverseGeocode(newCoords.latitude, newCoords.longitude);
  };

  const handleContinuar = () => {
    if (!direccion.trim()) {
      Alert.alert('Falta dirección', 'Por favor ingresa o confirma la dirección del reporte.');
      return;
    }
    onNext({
      latitud: coords.latitude,
      longitud: coords.longitude,
      direccion: direccion.trim(),
    });
  };

  return (
    <View style={styles.container}>
      {/* MAPA INTERACTIVO */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_DEFAULT}
          style={styles.map}
          initialRegion={{
            ...coords,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          }}
          onPress={handleMapPress}
        >
          <Marker
            coordinate={coords}
            draggable
            onDragEnd={handleMapPress}
          >
            <View style={styles.customMarker}>
              <MapPin size={32} color="#EA580C" fill="#EA580C" />
            </View>
          </Marker>
        </MapView>

        {/* Botón flotante: Usar mi ubicación GPS */}
        <TouchableOpacity
          style={styles.gpsButton}
          onPress={obtenerUbicacionActual}
          disabled={locating}
          activeOpacity={0.8}
        >
          {locating ? (
            <ActivityIndicator size="small" color="#EA580C" />
          ) : (
            <>
              <Crosshair size={18} color="#EA580C" />
              <Text style={styles.gpsButtonText}>Mi ubicación actual</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.mapHintBadge}>
          <Text style={styles.mapHintText}>Toca el mapa o arrastra el marcador</Text>
        </View>
      </View>

      {/* DETALLES DE DIRECCIÓN Y COORDENADAS */}
      <View style={styles.bottomCard}>
        <View style={styles.labelRow}>
          <MapPin size={16} color="#2563EB" />
          <Text style={styles.label}>Dirección o referencia</Text>
          {geocoding && <ActivityIndicator size="small" color="#2563EB" style={{ marginLeft: 6 }} />}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Ej: Av. Dolores con Calle Los Pinos"
          placeholderTextColor="#9CA3AF"
          value={direccion}
          onChangeText={setDireccion}
        />

        <View style={styles.coordsRow}>
          <Text style={styles.coordsText}>
            GPS: {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
          </Text>
        </View>

        {/* BOTONES DE NAVEGACIÓN */}
        <View style={styles.buttonsRow}>
          <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
            <ArrowLeft size={18} color="#4B5563" />
            <Text style={styles.backButtonText}>Atrás</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.nextButton} onPress={handleContinuar} activeOpacity={0.8}>
            <Text style={styles.nextButtonText}>Continuar a Fotos</Text>
            <ChevronRight size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  customMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  gpsButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  mapHintBadge: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  mapHintText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  bottomCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  coordsRow: {
    marginTop: 6,
    marginBottom: 14,
  },
  coordsText: {
    fontSize: 11,
    color: '#6B7280',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 4,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  nextButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default StepUbicacion;
