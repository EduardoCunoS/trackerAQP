// mobile/src/screens/Rutas/components/BuscarRutasModal.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { X, Navigation, ArrowRight, Route, Clock, CheckCircle } from 'lucide-react-native';
import { buscarRutasBackend } from '../../../api/rutas';
import { Coordenada, ResultadoBusqueda, RutaEncontrada, RutaCombinada } from '../../../types';

interface BuscarRutasModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectRuta?: (rutaId: number, nombre: string) => void;
}

const PUNTOS_PREDEFINIDOS: Array<{ nombre: string; coord: Coordenada }> = [
  { nombre: 'Plaza de Armas', coord: { lat: -16.3988, lng: -71.5369 } },
  { nombre: 'UNSA (Área de Ingenierías)', coord: { lat: -16.4055, lng: -71.519 } },
  { nombre: 'Terminal Terrestre Arequipa', coord: { lat: -16.425, lng: -71.547 } },
  { nombre: 'Mall Aventura Porongoche', coord: { lat: -16.4215, lng: -71.516 } },
  { nombre: 'Cayma (Av. Ejército)', coord: { lat: -16.388, lng: -71.542 } },
  { nombre: 'Cerro Colorado (Plaza)', coord: { lat: -16.365, lng: -71.565 } },
];

export const BuscarRutasModal: React.FC<BuscarRutasModalProps> = ({
  visible,
  onClose,
  onSelectRuta,
}) => {
  const [origen, setOrigen] = useState<Coordenada>(PUNTOS_PREDEFINIDOS[0].coord);
  const [origenNombre, setOrigenNombre] = useState(PUNTOS_PREDEFINIDOS[0].nombre);

  const [destino, setDestino] = useState<Coordenada>(PUNTOS_PREDEFINIDOS[1].coord);
  const [destinoNombre, setDestinoNombre] = useState(PUNTOS_PREDEFINIDOS[1].nombre);

  const [resultado, setResultado] = useState<ResultadoBusqueda | null>(null);
  const [loading, setLoading] = useState(false);
  const [tabActive, setTabActive] = useState<'directas' | 'combinadas'>('directas');

  const ejecutarBusqueda = async () => {
    try {
      setLoading(true);
      const res = await buscarRutasBackend(origen, destino);
      setResultado(res);
      if (res.rutas_directas && res.rutas_directas.length > 0) {
        setTabActive('directas');
      } else if (res.rutas_combinadas && res.rutas_combinadas.length > 0) {
        setTabActive('combinadas');
      }
    } catch (err) {
      console.warn('Error buscando rutas:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderRutaDirecta = (item: RutaEncontrada) => (
    <View style={styles.resultCard}>
      <View style={styles.cardHeader}>
        <View style={styles.codeTag}>
          <Text style={styles.codeTagText}>{item.nombre_ruta}</Text>
        </View>
        <Text style={styles.empresaTag}>{item.empresa}</Text>
      </View>
      <View style={styles.detailsGrid}>
        <Text style={styles.detailText}>Sentido: {item.sentido}</Text>
        <Text style={styles.detailText}>
          Caminata a paradero: {Math.round(item.distancia_a_origen)} m
        </Text>
      </View>
    </View>
  );

  const renderRutaCombinada = (item: RutaCombinada) => (
    <View style={styles.resultCard}>
      <View style={styles.combinadaHeader}>
        <Text style={styles.combinadaTitle}>Ruta Combinada con 1 Transbordo</Text>
        <View style={styles.badgeOrange}>
          <Clock size={12} color="#FFFFFF" />
          <Text style={styles.badgeOrangeText}>~{item.tiempo_estimado_minutos} min</Text>
        </View>
      </View>
      {item.rutas?.map((seg, idx) => (
        <View key={idx} style={styles.transbordoStep}>
          <Text style={styles.stepNum}>{idx + 1}</Text>
          <View style={styles.stepInfo}>
            <Text style={styles.stepTitle}>
              {seg.ruta.nombre_ruta} ({seg.ruta.empresa})
            </Text>
            <Text style={styles.stepSubtitle}>
              {idx === 0
                ? 'Tomar hasta punto de transbordo'
                : 'Tomar hacia destino final'}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>¿Cómo llegar en bus?</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Selector de Origen */}
            <Text style={styles.sectionLabel}>PUNTO DE ORIGEN</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {PUNTOS_PREDEFINIDOS.map((p) => {
                const isSelected = origenNombre === p.nombre;
                return (
                  <TouchableOpacity
                    key={p.nombre}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => {
                      setOrigen(p.coord);
                      setOrigenNombre(p.nombre);
                    }}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                      {p.nombre}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Selector de Destino */}
            <Text style={[styles.sectionLabel, { marginTop: 14 }]}>PUNTO DE DESTINO</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {PUNTOS_PREDEFINIDOS.map((p) => {
                const isSelected = destinoNombre === p.nombre;
                return (
                  <TouchableOpacity
                    key={p.nombre}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => {
                      setDestino(p.coord);
                      setDestinoNombre(p.nombre);
                    }}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                      {p.nombre}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Botón Buscar */}
            <TouchableOpacity
              style={styles.buscarBtn}
              onPress={ejecutarBusqueda}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Navigation size={18} color="#FFFFFF" />
                  <Text style={styles.buscarBtnText}>Calcular Rutas de Bus</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Resultados */}
            {resultado && (
              <View style={styles.resultsArea}>
                <View style={styles.tabBar}>
                  <TouchableOpacity
                    style={[styles.tabItem, tabActive === 'directas' && styles.tabItemActive]}
                    onPress={() => setTabActive('directas')}
                  >
                    <Text
                      style={[
                        styles.tabItemText,
                        tabActive === 'directas' && styles.tabItemTextActive,
                      ]}
                    >
                      Directas ({resultado.rutas_directas?.length || 0})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.tabItem, tabActive === 'combinadas' && styles.tabItemActive]}
                    onPress={() => setTabActive('combinadas')}
                  >
                    <Text
                      style={[
                        styles.tabItemText,
                        tabActive === 'combinadas' && styles.tabItemTextActive,
                      ]}
                    >
                      Combinadas ({resultado.rutas_combinadas?.length || 0})
                    </Text>
                  </TouchableOpacity>
                </View>

                {tabActive === 'directas' ? (
                  resultado.rutas_directas && resultado.rutas_directas.length > 0 ? (
                    resultado.rutas_directas.map((item, i) => (
                      <React.Fragment key={i}>{renderRutaDirecta(item)}</React.Fragment>
                    ))
                  ) : (
                    <Text style={styles.emptyResults}>No se encontraron rutas directas</Text>
                  )
                ) : resultado.rutas_combinadas && resultado.rutas_combinadas.length > 0 ? (
                  resultado.rutas_combinadas.map((item, i) => (
                    <React.Fragment key={i}>{renderRutaCombinada(item)}</React.Fragment>
                  ))
                ) : (
                  <Text style={styles.emptyResults}>No se encontraron rutas con transbordo</Text>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    marginTop: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  chipsScroll: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  chipText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  buscarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EA580C',
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  buscarBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resultsArea: {
    marginTop: 18,
    paddingBottom: 30,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 12,
  },
  tabItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#EA580C',
  },
  tabItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabItemTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  resultCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  codeTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codeTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  empresaTag: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  detailsGrid: {
    marginTop: 4,
    gap: 2,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
  },
  combinadaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  combinadaTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  badgeOrange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeOrangeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  transbordoStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  stepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
    lineHeight: 20,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  stepSubtitle: {
    fontSize: 11,
    color: '#6B7280',
  },
  emptyResults: {
    textAlign: 'center',
    paddingVertical: 20,
    color: '#9CA3AF',
    fontSize: 13,
  },
});

export default BuscarRutasModal;
