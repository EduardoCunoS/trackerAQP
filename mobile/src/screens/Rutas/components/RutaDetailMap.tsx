// mobile/src/screens/Rutas/components/RutaDetailMap.tsx
import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  FlatList,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Polyline, Marker, Callout, PROVIDER_DEFAULT } from 'react-native-maps';
import {
  ArrowLeft,
  Navigation,
  MapPin,
  Star,
  Layers,
  Crosshair,
  AlertCircle,
  RefreshCw,
} from 'lucide-react-native';
import { getRutaCompleta } from '../../../services/rutasService';
import { RutaCompleta, Paradero } from '../../../types';

interface RutaDetailMapProps {
  rutaId: number;
  onBack: () => void;
}

const AREQUIPA_REGION = {
  latitude: -16.40904,
  longitude: -71.53745,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

export const RutaDetailMap: React.FC<RutaDetailMapProps> = ({ rutaId, onBack }) => {
  const insets = useSafeAreaInsets();
  const [ruta, setRuta] = useState<RutaCompleta | null>(null);
  const [sentido, setSentido] = useState<'IDA' | 'VUELTA'>('IDA');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showParaderosList, setShowParaderosList] = useState(false);

  const mapRef = useRef<MapView | null>(null);

  const fetchRuta = async () => {
    try {
      setLoading(false);
      setError(null);
      const data = await getRutaCompleta(rutaId);
      setRuta(data);
    } catch (err: any) {
      setError(err?.message || 'Error al cargar los datos del recorrido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuta();
  }, [rutaId]);

  // Recorrido activo según sentido IDA / VUELTA
  const recorridoActivo = useMemo(() => {
    if (!ruta || !ruta.recorridos) return null;
    return ruta.recorridos.find((r) => r.sentido === sentido) || ruta.recorridos[0] || null;
  }, [ruta, sentido]);

  // Convertir coordenadas [lat, lng] a { latitude, longitude } para react-native-maps
  const polylineCoords = useMemo(() => {
    if (!recorridoActivo || !recorridoActivo.coordenadas) return [];
    return recorridoActivo.coordenadas.map(([lat, lng]) => ({
      latitude: Number(lat),
      longitude: Number(lng),
    }));
  }, [recorridoActivo]);

  // Color de la línea de ruta
  const rutaColor = useMemo(() => {
    if (recorridoActivo?.color_linea) return recorridoActivo.color_linea;
    return sentido === 'IDA' ? '#2563EB' : '#DC2626';
  }, [recorridoActivo, sentido]);

  // Ajustar cámara para encajar todas las coordenadas
  const fitRoute = () => {
    if (polylineCoords.length > 0 && mapRef.current) {
      mapRef.current.fitToCoordinates(polylineCoords, {
        edgePadding: {
          top: insets.top + 130,
          right: 40,
          bottom: insets.bottom + 160,
          left: 40,
        },
        animated: true,
      });
    }
  };

  useEffect(() => {
    if (polylineCoords.length > 0) {
      const timer = setTimeout(fitRoute, 500);
      return () => clearTimeout(timer);
    }
  }, [polylineCoords, sentido]);

  const centrarParadero = (paradero: Paradero) => {
    mapRef.current?.animateToRegion(
      {
        latitude: paradero.latitud,
        longitude: paradero.longitud,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      },
      400
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#EA580C" />
        <Text style={styles.loadingText}>Cargando mapa de ruta y paraderos...</Text>
      </View>
    );
  }

  if (error || !ruta) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={44} color="#EF4444" />
        <Text style={styles.errorTitle}>Error al cargar la ruta</Text>
        <Text style={styles.errorSubtitle}>{error || 'Ruta no encontrada'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchRuta}>
          <RefreshCw size={16} color="#FFFFFF" />
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.retryButton, styles.backBtnFallback]} onPress={onBack}>
          <Text style={styles.retryButtonText}>Volver a rutas</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* MAPA NATIVO */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        initialRegion={AREQUIPA_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
      >
        {/* POLILÍNEA DEL RECORRIDO (KML trazado) */}
        {polylineCoords.length > 0 && (
          <Polyline
            coordinates={polylineCoords}
            strokeColor={rutaColor}
            strokeWidth={recorridoActivo?.grosor_linea || 5}
            lineJoin="round"
            lineCap="round"
          />
        )}

        {/* PARADEROS CON MARCADORES NUMERADOS */}
        {recorridoActivo?.paraderos.map((paradero, index) => {
          const isPopular = paradero.es_popular;
          return (
            <Marker
              key={`${paradero.nombre}-${index}`}
              coordinate={{
                latitude: paradero.latitud,
                longitude: paradero.longitud,
              }}
              tracksViewChanges={false}
            >
              <View
                style={[
                  styles.markerCircle,
                  { backgroundColor: isPopular ? '#F59E0B' : rutaColor },
                ]}
              >
                <Text style={styles.markerText}>{index + 1}</Text>
              </View>
              <Callout tooltip>
                <View style={styles.calloutCard}>
                  <View style={styles.calloutHeader}>
                    <Text style={styles.calloutTitle}>{paradero.nombre}</Text>
                    {isPopular && <Star size={14} color="#F59E0B" fill="#F59E0B" />}
                  </View>
                  <Text style={styles.calloutSubtitle}>
                    Paradero {index + 1} • {sentido}
                  </Text>
                  {paradero.distancia_metros !== undefined && (
                    <Text style={styles.calloutDistance}>
                      Distancia aprox: {Math.round(paradero.distancia_metros)} m
                    </Text>
                  )}
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* HEADER FLOTANTE CON TÍTULO DE LA RUTA */}
      <View style={[styles.topBar, { top: insets.top + 10 }]}>
        <TouchableOpacity style={styles.iconButton} onPress={onBack} activeOpacity={0.7}>
          <ArrowLeft size={20} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <View style={styles.codeRow}>
            <View style={styles.codeBadge}>
              <Text style={styles.codeBadgeText}>{ruta.codigo}</Text>
            </View>
            <Text style={styles.empresaName} numberOfLines={1}>
              {ruta.empresa}
            </Text>
          </View>
          <Text style={styles.routeName} numberOfLines={1}>
            {ruta.nombre}
          </Text>
        </View>
      </View>

      {/* SELECTOR FLOTANTE IDA / VUELTA */}
      <View style={[styles.sentidoSelectorContainer, { top: insets.top + 74 }]}>
        <View style={styles.sentidoSegment}>
          <TouchableOpacity
            style={[
              styles.sentidoTab,
              sentido === 'IDA' && { backgroundColor: '#2563EB' },
            ]}
            onPress={() => setSentido('IDA')}
            activeOpacity={0.8}
          >
            <Navigation size={14} color={sentido === 'IDA' ? '#FFFFFF' : '#4B5563'} />
            <Text
              style={[
                styles.sentidoTabText,
                sentido === 'IDA' && styles.sentidoTabTextActive,
              ]}
            >
              Sentido IDA
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sentidoTab,
              sentido === 'VUELTA' && { backgroundColor: '#DC2626' },
            ]}
            onPress={() => setSentido('VUELTA')}
            activeOpacity={0.8}
          >
            <Navigation
              size={14}
              color={sentido === 'VUELTA' ? '#FFFFFF' : '#4B5563'}
              style={{ transform: [{ rotate: '180deg' }] }}
            />
            <Text
              style={[
                styles.sentidoTabText,
                sentido === 'VUELTA' && styles.sentidoTabTextActive,
              ]}
            >
              Sentido VUELTA
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* BOTONES FLOTANTES DE ACCIÓN RÁPIDA (Centrar / Lista Paraderos) */}
      <View style={[styles.floatingActions, { bottom: insets.bottom + 95 }]}>
        <TouchableOpacity style={styles.fab} onPress={fitRoute} activeOpacity={0.8}>
          <Crosshair size={20} color="#1F2937" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.fab, showParaderosList && styles.fabActive]}
          onPress={() => setShowParaderosList(!showParaderosList)}
          activeOpacity={0.8}
        >
          <Layers size={20} color={showParaderosList ? '#FFFFFF' : '#1F2937'} />
        </TouchableOpacity>
      </View>

      {/* TARJETA / PANEL INFERIOR DE PARADEROS */}
      <View style={[styles.bottomCard, { bottom: insets.bottom + 12 }]}>
        <View style={styles.bottomCardHeader}>
          <View style={styles.paraderosCountBadge}>
            <MapPin size={14} color="#EA580C" />
            <Text style={styles.paraderosCountText}>
              {recorridoActivo?.paraderos.length || 0} paraderos registrados
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowParaderosList(!showParaderosList)}
            activeOpacity={0.7}
          >
            <Text style={styles.toggleListText}>
              {showParaderosList ? 'Ocultar lista' : 'Ver paraderos'}
            </Text>
          </TouchableOpacity>
        </View>

        {showParaderosList && recorridoActivo?.paraderos && (
          <FlatList
            data={recorridoActivo.paraderos}
            keyExtractor={(_, idx) => String(idx)}
            style={styles.paraderosFlatList}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={styles.paraderoRow}
                onPress={() => centrarParadero(item)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.paraderoIndexBadge,
                    { backgroundColor: item.es_popular ? '#F59E0B' : rutaColor },
                  ]}
                >
                  <Text style={styles.paraderoIndexText}>{index + 1}</Text>
                </View>
                <View style={styles.paraderoRowInfo}>
                  <Text style={styles.paraderoRowName} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  {item.es_popular && (
                    <Text style={styles.popularLabel}>★ Paradero frecuente</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </View>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  errorTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  errorSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EA580C',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backBtnFallback: {
    backgroundColor: '#4B5563',
    marginTop: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  topBar: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    gap: 10,
  },
  iconButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  titleContainer: {
    flex: 1,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  codeBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  codeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  empresaName: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    flex: 1,
  },
  routeName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  sentidoSelectorContainer: {
    position: 'absolute',
    top: 78,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  sentidoSegment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sentidoTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  sentidoTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  sentidoTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  floatingActions: {
    position: 'absolute',
    right: 16,
    bottom: 95,
    gap: 10,
  },
  fab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  fabActive: {
    backgroundColor: '#EA580C',
  },
  markerCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  markerText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  calloutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    minWidth: 150,
    maxWidth: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  calloutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  calloutSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  calloutDistance: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  bottomCard: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    maxHeight: 220,
  },
  bottomCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paraderosCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paraderosCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  toggleListText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EA580C',
  },
  paraderosFlatList: {
    marginTop: 10,
  },
  paraderoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 10,
  },
  paraderoIndexBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paraderoIndexText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  paraderoRowInfo: {
    flex: 1,
  },
  paraderoRowName: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '500',
  },
  popularLabel: {
    fontSize: 10,
    color: '#D97706',
    fontWeight: '600',
  },
});

export default RutaDetailMap;
