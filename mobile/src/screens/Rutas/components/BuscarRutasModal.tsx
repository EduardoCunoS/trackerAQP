// mobile/src/screens/Rutas/components/BuscarRutasModal.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import MapView, {
  Marker,
  Polyline,
  Callout,
  PROVIDER_DEFAULT,
  MapPressEvent,
} from 'react-native-maps';
import * as Location from 'expo-location';
import {
  ArrowLeft,
  Navigation,
  Search,
  Trash2,
  Locate,
  Eye,
  EyeOff,
  Route,
  ChevronDown,
  ChevronUp,
  Crosshair,
  ArrowUpDown,
} from 'lucide-react-native';
import {
  buscarRutasBackend,
  buscarRutasCombinadasBackend,
} from '../../../api/rutas';
import {
  Coordenada,
  RutaEncontrada,
  RutaCombinada,
  ResultadoBusqueda,
} from '../../../types';
import { requestLocationPermission } from '../../../utils/permissions';

interface BuscarRutasModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectRuta?: (rutaId: number, nombre: string) => void;
}

const AREQUIPA_REGION = {
  latitude: -16.409047,
  longitude: -71.536952,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const formatearDistancia = (metros: number): string => {
  if (metros < 1000) {
    return `${Math.round(metros)} m`;
  }
  return `${(metros / 1000).toFixed(1)} km`;
};

const obtenerTipoRuta = (
  distanciaDestino: number
): {
  tipo: 'directa' | 'cercana' | 'aproximada';
  label: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
} => {
  if (distanciaDestino <= 50) {
    return {
      tipo: 'directa',
      label: 'Directa',
      textColor: '#166534',
      bgColor: '#DCFCE7',
      borderColor: '#BBF7D0',
    };
  }
  if (distanciaDestino <= 200) {
    return {
      tipo: 'cercana',
      label: 'Cercana',
      textColor: '#854D0E',
      bgColor: '#FEF9C3',
      borderColor: '#FEF08A',
    };
  }
  return {
    tipo: 'aproximada',
    label: 'Aproximada',
    textColor: '#9A3412',
    bgColor: '#FFEDD5',
    borderColor: '#FED7AA',
  };
};

const toLatLngList = (
  coords?: [number, number][]
): Array<{ latitude: number; longitude: number }> => {
  if (!Array.isArray(coords)) return [];
  const valid: Array<{ latitude: number; longitude: number }> = [];
  for (const pair of coords) {
    if (Array.isArray(pair) && pair.length >= 2) {
      const lat = Number(pair[0]);
      const lng = Number(pair[1]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        valid.push({ latitude: lat, longitude: lng });
      }
    }
  }
  return valid;
};

export const BuscarRutasModal: React.FC<BuscarRutasModalProps> = ({
  visible,
  onClose,
}) => {
  // Puntos A y B seleccionados libremente en el mapa
  const [puntoA, setPuntoA] = useState<Coordenada | null>(null);
  const [puntoB, setPuntoB] = useState<Coordenada | null>(null);
  const [labelA, setLabelA] = useState<string>('');
  const [labelB, setLabelB] = useState<string>('');
  const [modoSeleccion, setModoSeleccion] = useState<'A' | 'B'>('A');

  // Resultados y visibilidad en el mapa
  const [rutasDirectas, setRutasDirectas] = useState<RutaEncontrada[]>([]);
  const [rutasCombinadas, setRutasCombinadas] = useState<RutaCombinada[]>([]);
  const [rutasVisibles, setRutasVisibles] = useState<Record<string, boolean>>({});
  const [selectedRouteKey, setSelectedRouteKey] = useState<string | null>(null);

  // Estados de carga y UI
  const [loading, setLoading] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [buscandoCombinadas, setBuscandoCombinadas] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tabResultados, setTabResultados] = useState<'directas' | 'combinadas'>('directas');
  const [inputsCollapsed, setInputsCollapsed] = useState(false);
  const [sheetMinimized, setSheetMinimized] = useState(false);
  const [needsRecalc, setNeedsRecalc] = useState(false);

  const mapRef = useRef<MapView | null>(null);

  // Geocodificación inversa ligera para mostrar referencia de calle junto a coordenadas
  const resolverNombreLugar = async (
    coord: Coordenada,
    target: 'A' | 'B'
  ) => {
    const fallback = `${coord.lat.toFixed(4)}, ${coord.lng.toFixed(4)}`;
    if (target === 'A') setLabelA(fallback);
    else setLabelB(fallback);

    try {
      const res = await Location.reverseGeocodeAsync({
        latitude: coord.lat,
        longitude: coord.lng,
      });
      if (res && res.length > 0) {
        const item = res[0];
        const street = item.street || item.name || '';
        const streetNum = item.streetNumber ? ` ${item.streetNumber}` : '';
        const district = item.district || item.subregion || '';
        const texto = [street ? `${street}${streetNum}` : '', district]
          .filter(Boolean)
          .join(', ');
        if (texto) {
          if (target === 'A') setLabelA(texto);
          else setLabelB(texto);
        }
      }
    } catch {
      // Conservar coordenadas formateadas si falla geocodificación
    }
  };

  // Ajustar cámara del mapa a los puntos visibles
  const encuadrarCoordenadasEnMapa = useCallback(
    (
      extraCoords: Array<{ latitude: number; longitude: number }>,
      topPad = 140,
      bottomPad = 280
    ) => {
      if (!mapRef.current) return;
      const pts: Array<{ latitude: number; longitude: number }> = [...extraCoords];
      if (puntoA) pts.push({ latitude: puntoA.lat, longitude: puntoA.lng });
      if (puntoB) pts.push({ latitude: puntoB.lat, longitude: puntoB.lng });

      if (pts.length >= 2) {
        mapRef.current.fitToCoordinates(pts, {
          edgePadding: {
            top: topPad,
            right: 44,
            bottom: bottomPad,
            left: 44,
          },
          animated: true,
        });
      } else if (pts.length === 1) {
        mapRef.current.animateToRegion(
          {
            latitude: pts[0].latitude,
            longitude: pts[0].longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          },
          400
        );
      }
    },
    [puntoA, puntoB]
  );

  // Re-encuadrar todas las rutas actualmente visibles
  const centrarRutasActivas = useCallback(() => {
    const coordsVisibles: Array<{ latitude: number; longitude: number }> = [];

    if (tabResultados === 'directas') {
      rutasDirectas.forEach((r) => {
        if (rutasVisibles[`directa-${r.id}`]) {
          coordsVisibles.push(...toLatLngList(r.coordenadas));
        }
      });
    } else {
      rutasCombinadas.forEach((c) => {
        if (rutasVisibles[`combinada-${c.id}`]) {
          c.rutas.forEach((seg) => {
            coordsVisibles.push(...toLatLngList(seg.segmento_coordenadas));
          });
          if (c.punto_transbordo) {
            coordsVisibles.push({
              latitude: c.punto_transbordo.lat,
              longitude: c.punto_transbordo.lng,
            });
          }
        }
      });
    }

    const topPadding = inputsCollapsed ? 115 : 270;
    const bottomPadding =
      rutasDirectas.length > 0 || rutasCombinadas.length > 0
        ? sheetMinimized
          ? 120
          : Math.round(SCREEN_HEIGHT * 0.38)
        : 80;

    encuadrarCoordenadasEnMapa(coordsVisibles, topPadding, bottomPadding);
  }, [
    tabResultados,
    rutasDirectas,
    rutasCombinadas,
    rutasVisibles,
    inputsCollapsed,
    sheetMinimized,
    encuadrarCoordenadasEnMapa,
  ]);

  // Efecto para encuadrar cuando cambian las rutas visibles
  useEffect(() => {
    const hayResultados = rutasDirectas.length > 0 || rutasCombinadas.length > 0;
    if (!hayResultados) return;
    const timer = setTimeout(() => {
      centrarRutasActivas();
    }, 250);
    return () => clearTimeout(timer);
  }, [rutasVisibles, tabResultados]);

  if (!visible) return null;

  // Toque libre en cualquier punto del mapa (no limitado a paraderos)
  const handleMapPress = (e: MapPressEvent) => {
    if ((e.nativeEvent as any)?.action === 'marker-press') {
      return;
    }

    const { latitude, longitude } = e.nativeEvent.coordinate;
    const nuevaCoord: Coordenada = { lat: latitude, lng: longitude };

    const teniaResultados = rutasDirectas.length > 0 || rutasCombinadas.length > 0;

    if (modoSeleccion === 'A') {
      setPuntoA(nuevaCoord);
      resolverNombreLugar(nuevaCoord, 'A');
      setModoSeleccion('B');
    } else {
      setPuntoB(nuevaCoord);
      resolverNombreLugar(nuevaCoord, 'B');
    }

    if (teniaResultados) {
      setNeedsRecalc(true);
    }
  };

  // Usar GPS actual para Punto A (Origen)
  const handleUsarUbicacion = async () => {
    try {
      setLocatingGps(true);
      setError(null);
      const granted = await requestLocationPermission();
      if (!granted) return;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const miUbicacion: Coordenada = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };

      setPuntoA(miUbicacion);
      resolverNombreLugar(miUbicacion, 'A');
      setModoSeleccion('B');

      if (rutasDirectas.length > 0 || rutasCombinadas.length > 0) {
        setNeedsRecalc(true);
      }

      mapRef.current?.animateToRegion(
        {
          latitude: miUbicacion.lat,
          longitude: miUbicacion.lng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        450
      );
    } catch {
      setError('No se pudo obtener tu ubicación actual. Intenta tocar en el mapa.');
    } finally {
      setLocatingGps(false);
    }
  };

  // Intercambiar Origen A <-> Destino B
  const handleIntercambiarPuntos = () => {
    if (!puntoA && !puntoB) return;
    const prevA = puntoA;
    const prevLabelA = labelA;
    setPuntoA(puntoB);
    setLabelA(labelB);
    setPuntoB(prevA);
    setLabelB(prevLabelA);
    if (rutasDirectas.length > 0 || rutasCombinadas.length > 0) {
      setNeedsRecalc(true);
    }
  };

  // Limpiar todo el mapa
  const limpiarMapa = () => {
    setPuntoA(null);
    setPuntoB(null);
    setLabelA('');
    setLabelB('');
    setRutasDirectas([]);
    setRutasCombinadas([]);
    setRutasVisibles({});
    setSelectedRouteKey(null);
    setModoSeleccion('A');
    setError(null);
    setTabResultados('directas');
    setInputsCollapsed(false);
    setSheetMinimized(false);
    setNeedsRecalc(false);

    mapRef.current?.animateToRegion(AREQUIPA_REGION, 450);
  };

  // Búsqueda de rutas directas
  const handleBuscarDirectas = async () => {
    if (!puntoA || !puntoB) return;

    setLoading(true);
    setError(null);
    setRutasDirectas([]);
    setRutasCombinadas([]);
    setRutasVisibles({});
    setSelectedRouteKey(null);
    setNeedsRecalc(false);
    setTabResultados('directas');

    try {
      const resultados: ResultadoBusqueda = await buscarRutasBackend(puntoA, puntoB);
      const ordenadas = [...(resultados.rutas_directas || [])].sort(
        (a, b) => a.distancia_a_destino - b.distancia_a_destino
      );

      setRutasDirectas(ordenadas);

      if (ordenadas.length > 0) {
        const firstKey = `directa-${ordenadas[0].id}`;
        const vis: Record<string, boolean> = {};
        ordenadas.forEach((r, idx) => {
          vis[`directa-${r.id}`] = idx === 0;
        });
        setRutasVisibles(vis);
        setSelectedRouteKey(firstKey);
        setInputsCollapsed(true);
        setSheetMinimized(false);
      } else {
        setInputsCollapsed(true);
        setError(
          "No se encontraron rutas directas cercanas. Presiona 'Buscar Combinadas' para ver opciones con transbordo."
        );
      }
    } catch (err: any) {
      if (err?.response?.data?.error) {
        setError(`Error del servidor: ${err.response.data.error}`);
      } else if (err?.code === 'ECONNABORTED') {
        setError('La búsqueda tardó demasiado. Intenta con puntos más cercanos.');
      } else {
        setError('Error al conectar con el servidor. Verifica tu conexión.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Búsqueda de rutas combinadas (con transbordo)
  const handleBuscarCombinadas = async () => {
    if (!puntoA || !puntoB) return;

    setBuscandoCombinadas(true);
    setError(null);
    setNeedsRecalc(false);

    try {
      const resultados = await buscarRutasCombinadasBackend(puntoA, puntoB);
      if (resultados && resultados.length > 0) {
        setRutasCombinadas(resultados);
        setTabResultados('combinadas');
        const firstKey = `combinada-${resultados[0].id}`;
        const vis: Record<string, boolean> = { ...rutasVisibles };
        // Ocultar otras combinadas y mostrar la mejor seleccionada por defecto
        resultados.forEach((c, idx) => {
          vis[`combinada-${c.id}`] = idx === 0;
        });
        setRutasVisibles(vis);
        setSelectedRouteKey(firstKey);
        setInputsCollapsed(true);
        setSheetMinimized(false);
      } else {
        setError(
          'No se encontraron rutas combinadas posibles para estos puntos. Prueba ubicando los puntos cerca de avenidas principales.'
        );
      }
    } catch (err: any) {
      if (err?.response?.data?.error) {
        setError(`Error del servidor: ${err.response.data.error}`);
      } else {
        setError('Error al buscar rutas combinadas en el servidor.');
      }
    } finally {
      setBuscandoCombinadas(false);
    }
  };

  // Al tocar una tarjeta de ruta directa -> seleccionarla y mostrar su recorrido en el mapa
  const seleccionarRutaDirecta = (ruta: RutaEncontrada) => {
    const key = `directa-${ruta.id}`;
    setSelectedRouteKey(key);
    const nuevasVis: Record<string, boolean> = { ...rutasVisibles };
    rutasDirectas.forEach((r) => {
      nuevasVis[`directa-${r.id}`] = r.id === ruta.id;
    });
    setRutasVisibles(nuevasVis);
    setInputsCollapsed(true);

    const coords = toLatLngList(ruta.coordenadas);
    encuadrarCoordenadasEnMapa(
      coords,
      115,
      sheetMinimized ? 120 : Math.round(SCREEN_HEIGHT * 0.38)
    );
  };

  // Al tocar una tarjeta de ruta combinada -> seleccionarla y mostrar sus segmentos y transbordo
  const seleccionarRutaCombinada = (combinada: RutaCombinada) => {
    const key = `combinada-${combinada.id}`;
    setSelectedRouteKey(key);
    const nuevasVis: Record<string, boolean> = { ...rutasVisibles };
    rutasCombinadas.forEach((c) => {
      nuevasVis[`combinada-${c.id}`] = c.id === combinada.id;
    });
    setRutasVisibles(nuevasVis);
    setInputsCollapsed(true);

    const coords: Array<{ latitude: number; longitude: number }> = [];
    combinada.rutas.forEach((seg) => {
      coords.push(...toLatLngList(seg.segmento_coordenadas));
    });
    if (combinada.punto_transbordo) {
      coords.push({
        latitude: combinada.punto_transbordo.lat,
        longitude: combinada.punto_transbordo.lng,
      });
    }
    encuadrarCoordenadasEnMapa(
      coords,
      115,
      sheetMinimized ? 120 : Math.round(SCREEN_HEIGHT * 0.38)
    );
  };

  // Alternar visibilidad individual (icono ojo) para comparar varias rutas
  const toggleVisibilidadIndividual = (key: string) => {
    setRutasVisibles((prev) => {
      const nextVal = !prev[key];
      if (nextVal) setSelectedRouteKey(key);
      return { ...prev, [key]: nextVal };
    });
  };

  const mostrarTodasTabActual = () => {
    const next: Record<string, boolean> = { ...rutasVisibles };
    if (tabResultados === 'directas') {
      rutasDirectas.forEach((r) => {
        next[`directa-${r.id}`] = true;
      });
    } else {
      rutasCombinadas.forEach((c) => {
        next[`combinada-${c.id}`] = true;
      });
    }
    setRutasVisibles(next);
  };

  const ocultarTodasTabActual = () => {
    const next: Record<string, boolean> = { ...rutasVisibles };
    if (tabResultados === 'directas') {
      rutasDirectas.forEach((r) => {
        next[`directa-${r.id}`] = false;
      });
    } else {
      rutasCombinadas.forEach((c) => {
        next[`combinada-${c.id}`] = false;
      });
    }
    setRutasVisibles(next);
  };

  // Contadores estilo versión Web
  const directasExactasCount = rutasDirectas.filter(
    (r) => r.distancia_a_destino <= 50
  ).length;
  const cercanasCount = rutasDirectas.filter(
    (r) => r.distancia_a_destino > 50 && r.distancia_a_destino <= 200
  ).length;
  const aproximadasCount = rutasDirectas.filter(
    (r) => r.distancia_a_destino > 200
  ).length;

  const mostrarPanelInferior =
    rutasDirectas.length > 0 || rutasCombinadas.length > 0 || Boolean(error);

  return (
    <View style={styles.container}>
      {/* ==================== MAPA INTERACTIVO ==================== */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        initialRegion={AREQUIPA_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        onPress={handleMapPress}
      >
        {/* Marcador A (Origen) */}
        {puntoA && (
          <Marker
            coordinate={{ latitude: puntoA.lat, longitude: puntoA.lng }}
            draggable
            onDragEnd={(e) => {
              const { latitude, longitude } = e.nativeEvent.coordinate;
              const nueva = { lat: latitude, lng: longitude };
              setPuntoA(nueva);
              resolverNombreLugar(nueva, 'A');
              if (rutasDirectas.length > 0 || rutasCombinadas.length > 0) {
                setNeedsRecalc(true);
              }
            }}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.markerOrigin}>
              <Text style={styles.markerLetter}>A</Text>
            </View>
            <Callout tooltip>
              <View style={styles.calloutBox}>
                <Text style={styles.calloutTitle}>Punto de Origen (A)</Text>
                <Text style={styles.calloutSub}>
                  {labelA || `${puntoA.lat.toFixed(4)}, ${puntoA.lng.toFixed(4)}`}
                </Text>
              </View>
            </Callout>
          </Marker>
        )}

        {/* Marcador B (Destino) */}
        {puntoB && (
          <Marker
            coordinate={{ latitude: puntoB.lat, longitude: puntoB.lng }}
            draggable
            onDragEnd={(e) => {
              const { latitude, longitude } = e.nativeEvent.coordinate;
              const nueva = { lat: latitude, lng: longitude };
              setPuntoB(nueva);
              resolverNombreLugar(nueva, 'B');
              if (rutasDirectas.length > 0 || rutasCombinadas.length > 0) {
                setNeedsRecalc(true);
              }
            }}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.markerDest}>
              <Text style={styles.markerLetter}>B</Text>
            </View>
            <Callout tooltip>
              <View style={styles.calloutBox}>
                <Text style={styles.calloutTitle}>Punto de Destino (B)</Text>
                <Text style={styles.calloutSub}>
                  {labelB || `${puntoB.lat.toFixed(4)}, ${puntoB.lng.toFixed(4)}`}
                </Text>
              </View>
            </Callout>
          </Marker>
        )}

        {/* Polilíneas de Rutas Directas Visibles */}
        {tabResultados === 'directas' &&
          rutasDirectas.map((ruta) => {
            const key = `directa-${ruta.id}`;
            if (!rutasVisibles[key]) return null;
            const coords = toLatLngList(ruta.coordenadas);
            if (coords.length < 2) return null;

            const isSelected = selectedRouteKey === key;
            const firstPt = coords[0];
            const lastPt = coords[coords.length - 1];
            const routeColor = ruta.color || '#3B82F6';

            return (
              <React.Fragment key={key}>
                {/* Línea punteada de caminata Origen A -> Subida al bus */}
                {puntoA && isSelected && (
                  <Polyline
                    coordinates={[
                      { latitude: puntoA.lat, longitude: puntoA.lng },
                      firstPt,
                    ]}
                    strokeColor="#10B981"
                    strokeWidth={3}
                    lineDashPattern={[5, 5]}
                  />
                )}

                {/* Trazado principal de la ruta de bus */}
                <Polyline
                  coordinates={coords}
                  strokeColor={routeColor}
                  strokeWidth={isSelected ? 6 : 4}
                  lineCap="round"
                  lineJoin="round"
                  tappable
                  onPress={() => seleccionarRutaDirecta(ruta)}
                />

                {/* Línea punteada de caminata Bajada del bus -> Destino B */}
                {puntoB && isSelected && (
                  <Polyline
                    coordinates={[
                      lastPt,
                      { latitude: puntoB.lat, longitude: puntoB.lng },
                    ]}
                    strokeColor="#EF4444"
                    strokeWidth={3}
                    lineDashPattern={[5, 5]}
                  />
                )}

                {/* Nodos de subida y bajada en la ruta activa */}
                {isSelected && (
                  <>
                    <Marker
                      coordinate={firstPt}
                      anchor={{ x: 0.5, y: 0.5 }}
                      tracksViewChanges={false}
                    >
                      <View
                        style={[
                          styles.stopDot,
                          { borderColor: '#10B981' },
                        ]}
                      />
                    </Marker>
                    <Marker
                      coordinate={lastPt}
                      anchor={{ x: 0.5, y: 0.5 }}
                      tracksViewChanges={false}
                    >
                      <View
                        style={[
                          styles.stopDot,
                          { borderColor: '#EF4444' },
                        ]}
                      />
                    </Marker>
                  </>
                )}
              </React.Fragment>
            );
          })}

        {/* Polilíneas y Marcador T de Rutas Combinadas Visibles */}
        {tabResultados === 'combinadas' &&
          rutasCombinadas.map((combinada) => {
            const key = `combinada-${combinada.id}`;
            if (!rutasVisibles[key]) return null;
            const isSelected = selectedRouteKey === key;

            return (
              <React.Fragment key={key}>
                {combinada.rutas.map((segmento, idx) => {
                  const segCoords = toLatLngList(segmento.segmento_coordenadas);
                  if (segCoords.length < 2) return null;
                  const segColor = idx === 0 ? '#8B5CF6' : '#EC4899';

                  return (
                    <Polyline
                      key={`${key}-seg-${idx}`}
                      coordinates={segCoords}
                      strokeColor={segColor}
                      strokeWidth={isSelected ? 6 : 4}
                      lineDashPattern={idx === 0 ? undefined : [6, 6]}
                      lineCap="round"
                      lineJoin="round"
                      tappable
                      onPress={() => seleccionarRutaCombinada(combinada)}
                    />
                  );
                })}

                {combinada.punto_transbordo && (
                  <Marker
                    coordinate={{
                      latitude: combinada.punto_transbordo.lat,
                      longitude: combinada.punto_transbordo.lng,
                    }}
                    anchor={{ x: 0.5, y: 0.5 }}
                  >
                    <View style={styles.markerTransfer}>
                      <Text style={styles.markerTransferLetter}>T</Text>
                    </View>
                    <Callout tooltip>
                      <View style={styles.calloutBox}>
                        <Text style={styles.calloutTitle}>
                          Punto de Transbordo
                        </Text>
                        <Text style={styles.calloutSub}>
                          Cambio de bus aquí • Caminata:{' '}
                          {formatearDistancia(
                            combinada.distancia_transbordo || 0
                          )}
                        </Text>
                      </View>
                    </Callout>
                  </Marker>
                )}
              </React.Fragment>
            );
          })}
      </MapView>

      {/* ==================== PANEL SUPERIOR FLOTANTE ==================== */}
      <View style={styles.topPanel}>
        {/* Cabecera del buscador */}
        <View style={styles.topHeaderRow}>
          <TouchableOpacity
            style={styles.iconCircleBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <ArrowLeft size={19} color="#1F2937" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.brandTitleWrap}
            activeOpacity={0.8}
            onPress={() => setInputsCollapsed((prev) => !prev)}
          >
            <View style={styles.brandRow}>
              <Navigation size={16} color="#EF4444" />
              <Text style={styles.brandTitle}>Buscar Ruta</Text>
            </View>
            <Text style={styles.brandSubtitle} numberOfLines={1}>
              {inputsCollapsed && puntoA && puntoB
                ? `${labelA || 'Origen'} → ${labelB || 'Destino'}`
                : 'Toca el mapa para marcar inicio y fin'}
            </Text>
          </TouchableOpacity>

          <View style={styles.topRightActions}>
            {(puntoA || puntoB) && (
              <TouchableOpacity
                style={styles.clearIconBtn}
                onPress={limpiarMapa}
                activeOpacity={0.7}
              >
                <Trash2 size={17} color="#EF4444" />
              </TouchableOpacity>
            )}
            {(puntoA || puntoB) && (
              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={() => setInputsCollapsed((prev) => !prev)}
                activeOpacity={0.7}
              >
                {inputsCollapsed ? (
                  <ChevronDown size={18} color="#374151" />
                ) : (
                  <ChevronUp size={18} color="#374151" />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Banner rápido de recálculo cuando el usuario mueve A o B con el panel colapsado */}
        {inputsCollapsed && needsRecalc && puntoA && puntoB && (
          <TouchableOpacity
            style={styles.recalcBanner}
            onPress={handleBuscarDirectas}
            activeOpacity={0.85}
          >
            <Search size={14} color="#FFFFFF" />
            <Text style={styles.recalcBannerText}>
              Puntos actualizados • Toca para recalcular rutas
            </Text>
          </TouchableOpacity>
        )}

        {/* Selectores expandidos de Origen A y Destino B (inspirados en Web Home.tsx) */}
        {!inputsCollapsed && (
          <View style={styles.inputsSection}>
            {/* Selector Punto A */}
            <TouchableOpacity
              style={[
                styles.pointSelectorCard,
                modoSeleccion === 'A'
                  ? styles.pointSelectorOriginActive
                  : styles.pointSelectorIdle,
              ]}
              activeOpacity={0.85}
              onPress={() => setModoSeleccion('A')}
            >
              <View style={styles.badgeCircleA}>
                <Text style={styles.badgeCircleText}>A</Text>
              </View>
              <View style={styles.pointTextCol}>
                <Text style={styles.pointRoleLabel}>ORIGEN</Text>
                <Text
                  style={[
                    styles.pointCoordText,
                    !puntoA && styles.pointPlaceholderText,
                  ]}
                  numberOfLines={1}
                >
                  {puntoA
                    ? labelA ||
                      `${puntoA.lat.toFixed(4)}, ${puntoA.lng.toFixed(4)}`
                    : 'Toca en cualquier punto del mapa...'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.gpsBtn}
                onPress={handleUsarUbicacion}
                disabled={locatingGps}
                activeOpacity={0.75}
              >
                {locatingGps ? (
                  <ActivityIndicator size="small" color="#10B981" />
                ) : (
                  <Locate size={17} color="#059669" />
                )}
              </TouchableOpacity>
            </TouchableOpacity>

            {/* Selector Punto B */}
            <TouchableOpacity
              style={[
                styles.pointSelectorCard,
                modoSeleccion === 'B'
                  ? styles.pointSelectorDestActive
                  : styles.pointSelectorIdle,
              ]}
              activeOpacity={0.85}
              onPress={() => setModoSeleccion('B')}
            >
              <View style={styles.badgeCircleB}>
                <Text style={styles.badgeCircleText}>B</Text>
              </View>
              <View style={styles.pointTextCol}>
                <Text style={styles.pointRoleLabel}>DESTINO</Text>
                <Text
                  style={[
                    styles.pointCoordText,
                    !puntoB && styles.pointPlaceholderText,
                  ]}
                  numberOfLines={1}
                >
                  {puntoB
                    ? labelB ||
                      `${puntoB.lat.toFixed(4)}, ${puntoB.lng.toFixed(4)}`
                    : 'Toca en cualquier punto del mapa...'}
                </Text>
              </View>
              {puntoA && puntoB && (
                <TouchableOpacity
                  style={styles.swapBtn}
                  onPress={handleIntercambiarPuntos}
                  activeOpacity={0.75}
                >
                  <ArrowUpDown size={16} color="#4B5563" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>

            {/* Botones de Búsqueda */}
            <View style={styles.searchBtnsRow}>
              <TouchableOpacity
                style={[
                  styles.primarySearchBtn,
                  (!puntoA || !puntoB || loading) && styles.btnDisabled,
                ]}
                disabled={!puntoA || !puntoB || loading}
                onPress={handleBuscarDirectas}
                activeOpacity={0.85}
              >
                {loading ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.primarySearchBtnText}>Buscando...</Text>
                  </>
                ) : (
                  <>
                    <Search size={16} color="#FFFFFF" />
                    <Text style={styles.primarySearchBtnText}>
                      Buscar Rutas
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.combinedSearchBtn,
                  (!puntoA || !puntoB || buscandoCombinadas) &&
                    styles.btnDisabled,
                ]}
                disabled={!puntoA || !puntoB || buscandoCombinadas}
                onPress={handleBuscarCombinadas}
                activeOpacity={0.85}
              >
                {buscandoCombinadas ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Route size={16} color="#FFFFFF" />
                    <Text style={styles.combinedSearchBtnText}>Combinadas</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Píldora flotante de instrucción en el mapa */}
      {!mostrarPanelInferior && (
        <View
          style={[
            styles.instructionPill,
            { top: inputsCollapsed ? 76 : 254 },
          ]}
          pointerEvents="none"
        >
          <View
            style={[
              styles.instructionDot,
              {
                backgroundColor:
                  modoSeleccion === 'A' ? '#10B981' : '#EF4444',
              },
            ]}
          />
          <Text style={styles.instructionPillText}>
            {modoSeleccion === 'A'
              ? 'Toca el mapa para elegir el punto de INICIO'
              : 'Toca el mapa para elegir el punto de DESTINO'}
          </Text>
        </View>
      )}

      {/* Botón flotante para re-encuadrar la ruta en el mapa */}
      {(puntoA || puntoB) && (
        <TouchableOpacity
          style={[
            styles.recenterFab,
            {
              bottom: mostrarPanelInferior
                ? sheetMinimized
                  ? 96
                  : Math.min(Math.round(SCREEN_HEIGHT * 0.42) + 14, 340)
                : 20,
            },
          ]}
          onPress={centrarRutasActivas}
          activeOpacity={0.8}
        >
          <Crosshair size={20} color="#1F2937" />
        </TouchableOpacity>
      )}

      {/* ==================== PANEL INFERIOR DE RESULTADOS ==================== */}
      {mostrarPanelInferior && (
        <View
          style={[
            styles.bottomSheet,
            sheetMinimized ? styles.bottomSheetMin : styles.bottomSheetExpanded,
          ]}
        >
          {/* Barra superior táctil para minimizar / expandir lista */}
          <TouchableOpacity
            style={styles.sheetHandleArea}
            activeOpacity={0.8}
            onPress={() => setSheetMinimized((prev) => !prev)}
          >
            <View style={styles.sheetHandleBar} />
            <View style={styles.sheetHeaderRow}>
              <View style={styles.sheetTabsRow}>
                <TouchableOpacity
                  style={[
                    styles.sheetTabBtn,
                    tabResultados === 'directas' && styles.sheetTabBtnActive,
                  ]}
                  onPress={() => {
                    setTabResultados('directas');
                    setSheetMinimized(false);
                  }}
                >
                  <Text
                    style={[
                      styles.sheetTabText,
                      tabResultados === 'directas' && styles.sheetTabTextActive,
                    ]}
                  >
                    Directas ({rutasDirectas.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.sheetTabBtn,
                    tabResultados === 'combinadas' &&
                      styles.sheetTabBtnPurpleActive,
                  ]}
                  onPress={() => {
                    if (rutasCombinadas.length === 0 && !buscandoCombinadas) {
                      handleBuscarCombinadas();
                    } else {
                      setTabResultados('combinadas');
                      setSheetMinimized(false);
                    }
                  }}
                >
                  {buscandoCombinadas ? (
                    <ActivityIndicator size="small" color="#7C3AED" />
                  ) : (
                    <Text
                      style={[
                        styles.sheetTabText,
                        tabResultados === 'combinadas' &&
                          styles.sheetTabTextPurpleActive,
                      ]}
                    >
                      Combinadas ({rutasCombinadas.length})
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.minimizeToggleBtn}
                onPress={() => setSheetMinimized((prev) => !prev)}
              >
                <Text style={styles.minimizeToggleText}>
                  {sheetMinimized ? 'Ver lista' : 'Mapa'}
                </Text>
                {sheetMinimized ? (
                  <ChevronUp size={16} color="#EA580C" />
                ) : (
                  <ChevronDown size={16} color="#EA580C" />
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {!sheetMinimized && (
            <ScrollView
              style={styles.resultsScroll}
              contentContainerStyle={styles.resultsScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Alerta de error o aviso */}
              {error && (
                <View style={styles.errorAlertBox}>
                  <Text style={styles.errorAlertText}>{error}</Text>
                  {rutasDirectas.length === 0 &&
                    rutasCombinadas.length === 0 && (
                      <TouchableOpacity
                        style={styles.tryCombinedInlineBtn}
                        onPress={handleBuscarCombinadas}
                        disabled={buscandoCombinadas}
                      >
                        {buscandoCombinadas ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Route size={15} color="#FFFFFF" />
                            <Text style={styles.tryCombinedInlineText}>
                              Buscar Rutas Combinadas
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                </View>
              )}

              {/* CONTENIDO TAB: RUTAS DIRECTAS */}
              {tabResultados === 'directas' && rutasDirectas.length > 0 && (
                <>
                  {/* Resumen de categorías y botones Todas / Ninguna (diseño Web) */}
                  <View style={styles.summaryFilterRow}>
                    <View style={styles.categoryPillsWrap}>
                      {directasExactasCount > 0 && (
                        <View
                          style={[
                            styles.catCountPill,
                            { backgroundColor: '#DCFCE7' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.catCountPillText,
                              { color: '#166534' },
                            ]}
                          >
                            {directasExactasCount} directas
                          </Text>
                        </View>
                      )}
                      {cercanasCount > 0 && (
                        <View
                          style={[
                            styles.catCountPill,
                            { backgroundColor: '#FEF9C3' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.catCountPillText,
                              { color: '#854D0E' },
                            ]}
                          >
                            {cercanasCount} cercanas
                          </Text>
                        </View>
                      )}
                      {aproximadasCount > 0 && (
                        <View
                          style={[
                            styles.catCountPill,
                            { backgroundColor: '#FFEDD5' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.catCountPillText,
                              { color: '#9A3412' },
                            ]}
                          >
                            {aproximadasCount} aprox.
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.bulkVisibilityRow}>
                      <TouchableOpacity
                        style={styles.showAllBtn}
                        onPress={mostrarTodasTabActual}
                      >
                        <Text style={styles.showAllBtnText}>Todas</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.hideAllBtn}
                        onPress={ocultarTodasTabActual}
                      >
                        <Text style={styles.hideAllBtnText}>Ninguna</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {rutasDirectas.map((ruta) => {
                    const key = `directa-${ruta.id}`;
                    const isVisible = Boolean(rutasVisibles[key]);
                    const isSelected = selectedRouteKey === key && isVisible;
                    const tipoInfo = obtenerTipoRuta(ruta.distancia_a_destino);
                    const routeColor = ruta.color || '#3B82F6';

                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.routeCard,
                          isSelected && {
                            borderColor: routeColor,
                            borderWidth: 2,
                            backgroundColor: '#FFFBF7',
                          },
                          !isVisible && styles.routeCardHidden,
                        ]}
                        activeOpacity={0.82}
                        onPress={() => seleccionarRutaDirecta(ruta)}
                      >
                        <View style={styles.routeCardTop}>
                          <View
                            style={[
                              styles.routeColorBar,
                              { backgroundColor: routeColor },
                            ]}
                          />
                          <View style={styles.routeCardTitleCol}>
                            <Text
                              style={styles.routeCardName}
                              numberOfLines={1}
                            >
                              {ruta.nombre_ruta}
                            </Text>
                            <Text
                              style={styles.routeCardEmpresa}
                              numberOfLines={1}
                            >
                              {ruta.empresa}
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={styles.eyeBtn}
                            onPress={() => toggleVisibilidadIndividual(key)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            {isVisible ? (
                              <Eye size={18} color="#374151" />
                            ) : (
                              <EyeOff size={18} color="#9CA3AF" />
                            )}
                          </TouchableOpacity>
                        </View>

                        <View style={styles.badgesRow}>
                          <View
                            style={[
                              styles.sentidoPill,
                              ruta.sentido === 'IDA'
                                ? styles.sentidoIda
                                : styles.sentidoVuelta,
                            ]}
                          >
                            <Text
                              style={[
                                styles.sentidoPillText,
                                ruta.sentido === 'IDA'
                                  ? styles.sentidoIdaText
                                  : styles.sentidoVueltaText,
                              ]}
                            >
                              {ruta.sentido}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.tipoRutaPill,
                              {
                                backgroundColor: tipoInfo.bgColor,
                                borderColor: tipoInfo.borderColor,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.tipoRutaPillText,
                                { color: tipoInfo.textColor },
                              ]}
                            >
                              {tipoInfo.label}
                            </Text>
                          </View>

                          {isSelected && (
                            <View style={styles.activeMapBadge}>
                              <Text style={styles.activeMapBadgeText}>
                                Mostrando en mapa
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.distancesRow}>
                          <View style={styles.distanceItem}>
                            <Text style={styles.distanceLabel}>
                              Al origen (A):
                            </Text>
                            <Text style={styles.distanceVal}>
                              {formatearDistancia(ruta.distancia_a_origen)}
                            </Text>
                          </View>
                          <View style={styles.distanceItem}>
                            <Text style={styles.distanceLabel}>
                              Al destino (B):
                            </Text>
                            <Text
                              style={[
                                styles.distanceVal,
                                { color: tipoInfo.textColor },
                              ]}
                            >
                              {formatearDistancia(ruta.distancia_a_destino)}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}

              {/* CONTENIDO TAB: RUTAS COMBINADAS */}
              {tabResultados === 'combinadas' && rutasCombinadas.length > 0 && (
                <>
                  <View style={styles.summaryFilterRow}>
                    <Text style={styles.combinedSubtitleHint}>
                      Con transbordo • Toca una opción para ver su ruta
                    </Text>
                    <View style={styles.bulkVisibilityRow}>
                      <TouchableOpacity
                        style={styles.showAllBtn}
                        onPress={mostrarTodasTabActual}
                      >
                        <Text style={styles.showAllBtnText}>Todas</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.hideAllBtn}
                        onPress={ocultarTodasTabActual}
                      >
                        <Text style={styles.hideAllBtnText}>Ninguna</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {rutasCombinadas.map((combinada) => {
                    const key = `combinada-${combinada.id}`;
                    const isVisible = Boolean(rutasVisibles[key]);
                    const isSelected = selectedRouteKey === key && isVisible;

                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.routeCard,
                          styles.combinedCardBorder,
                          isSelected && styles.combinedCardSelected,
                          !isVisible && styles.routeCardHidden,
                        ]}
                        activeOpacity={0.82}
                        onPress={() => seleccionarRutaCombinada(combinada)}
                      >
                        <View style={styles.routeCardTop}>
                          <Route size={17} color="#7C3AED" />
                          <View style={styles.routeCardTitleCol}>
                            <Text style={styles.routeCardName}>
                              Ruta Combinada (~
                              {combinada.tiempo_estimado_minutos} min)
                            </Text>
                            <Text style={styles.routeCardEmpresa}>
                              Distancia total:{' '}
                              {formatearDistancia(combinada.distancia_total)}
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={styles.eyeBtn}
                            onPress={() => toggleVisibilidadIndividual(key)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            {isVisible ? (
                              <Eye size={18} color="#374151" />
                            ) : (
                              <EyeOff size={18} color="#9CA3AF" />
                            )}
                          </TouchableOpacity>
                        </View>

                        {/* Segmentos 1 y 2 */}
                        <View style={styles.segmentsContainer}>
                          {combinada.rutas.map((seg, idx) => (
                            <View key={idx} style={styles.segmentBox}>
                              <View
                                style={[
                                  styles.segmentBar,
                                  {
                                    backgroundColor:
                                      idx === 0 ? '#8B5CF6' : '#EC4899',
                                  },
                                ]}
                              />
                              <View style={styles.segmentInfo}>
                                <Text
                                  style={styles.segmentTitle}
                                  numberOfLines={1}
                                >
                                  {idx + 1}. {seg.ruta.nombre_ruta} (
                                  {seg.ruta.empresa})
                                </Text>
                                <Text style={styles.segmentMeta}>
                                  {seg.ruta.sentido} • Tramo de{' '}
                                  {formatearDistancia(seg.distancia)}
                                </Text>
                              </View>
                            </View>
                          ))}
                        </View>

                        <View style={styles.distancesRow}>
                          <Text style={styles.distanceLabel}>
                            Caminata en transbordo (T):
                          </Text>
                          <Text
                            style={[
                              styles.distanceVal,
                              {
                                color:
                                  (combinada.distancia_transbordo || 0) <= 50
                                    ? '#166534'
                                    : '#9A3412',
                              },
                            ]}
                          >
                            {formatearDistancia(
                              combinada.distancia_transbordo || 0
                            )}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  map: {
    width: '100%',
    height: '100%',
  },

  // Marcadores personalizados A, B y T (fieles a la versión Web)
  markerOrigin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  markerDest: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EF4444',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  markerLetter: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  markerTransfer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#8B5CF6',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  markerTransferLetter: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  stopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
  },
  calloutBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 150,
    maxWidth: 230,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  calloutTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  calloutSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },

  // Panel superior flotante
  topPanel: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleWrap: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 1,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recalcBanner: {
    marginTop: 8,
    backgroundColor: '#EA580C',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  recalcBannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  inputsSection: {
    marginTop: 10,
    gap: 8,
  },
  pointSelectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    gap: 10,
  },
  pointSelectorIdle: {
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  pointSelectorOriginActive: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  pointSelectorDestActive: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  badgeCircleA: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCircleB: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCircleText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  pointTextCol: {
    flex: 1,
  },
  pointRoleLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.4,
  },
  pointCoordText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 1,
  },
  pointPlaceholderText: {
    color: '#9CA3AF',
    fontWeight: '400',
  },
  gpsBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  primarySearchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EA580C',
    paddingVertical: 11,
    borderRadius: 12,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  primarySearchBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  combinedSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
  },
  combinedSearchBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.48,
  },

  // Píldora flotante de instrucción
  instructionPill: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  instructionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  instructionPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },

  // Botón flotante centrar
  recenterFab: {
    position: 'absolute',
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  // Panel inferior deslizable / colapsable de resultados
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  bottomSheetExpanded: {
    maxHeight: '42%',
  },
  bottomSheetMin: {
    maxHeight: 82,
  },
  sheetHandleArea: {
    paddingTop: 8,
    paddingHorizontal: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sheetHandleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  sheetTabBtnActive: {
    backgroundColor: '#FFEDD5',
  },
  sheetTabBtnPurpleActive: {
    backgroundColor: '#EDE9FE',
  },
  sheetTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  sheetTabTextActive: {
    color: '#C2410C',
    fontWeight: '700',
  },
  sheetTabTextPurpleActive: {
    color: '#6D28D9',
    fontWeight: '700',
  },
  minimizeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  minimizeToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
  },

  resultsScroll: {
    paddingHorizontal: 14,
  },
  resultsScrollContent: {
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 16,
  },

  // Alertas y botones inline
  errorAlertBox: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  errorAlertText: {
    fontSize: 12.5,
    color: '#B91C1C',
    lineHeight: 18,
  },
  tryCombinedInlineBtn: {
    marginTop: 10,
    backgroundColor: '#7C3AED',
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tryCombinedInlineText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Resumen de filtros Todas / Ninguna
  summaryFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  categoryPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  catCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  catCountPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  combinedSubtitleHint: {
    fontSize: 11.5,
    color: '#6B7280',
    flex: 1,
  },
  bulkVisibilityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  showAllBtn: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  showAllBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  hideAllBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hideAllBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
  },

  // Tarjetas de Rutas (adaptadas de Web Home.tsx)
  routeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  routeCardHidden: {
    opacity: 0.52,
    backgroundColor: '#F9FAFB',
  },
  combinedCardBorder: {
    borderColor: '#DDD6FE',
  },
  combinedCardSelected: {
    borderColor: '#8B5CF6',
    borderWidth: 2,
    backgroundColor: '#FAF5FF',
  },
  routeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  routeColorBar: {
    width: 6,
    height: 36,
    borderRadius: 3,
  },
  routeCardTitleCol: {
    flex: 1,
  },
  routeCardName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  routeCardEmpresa: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 1,
  },
  eyeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sentidoPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sentidoIda: {
    backgroundColor: '#FFEDD5',
  },
  sentidoVuelta: {
    backgroundColor: '#DBEAFE',
  },
  sentidoPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sentidoIdaText: {
    color: '#C2410C',
  },
  sentidoVueltaText: {
    color: '#1D4ED8',
  },
  tipoRutaPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  tipoRutaPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeMapBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  activeMapBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  distancesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 7,
  },
  distanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  distanceLabel: {
    fontSize: 11.5,
    color: '#6B7280',
  },
  distanceVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },

  // Segmentos de rutas combinadas
  segmentsContainer: {
    gap: 6,
    marginBottom: 8,
  },
  segmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 8,
  },
  segmentBar: {
    width: 4,
    height: 28,
    borderRadius: 2,
  },
  segmentInfo: {
    flex: 1,
  },
  segmentTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1F2937',
  },
  segmentMeta: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 1,
  },
});

export default BuscarRutasModal;
