// mobile/src/screens/Foro/ForoScreen.tsx
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MessageSquare, Filter, AlertTriangle, RefreshCw } from 'lucide-react-native';
import {
  previewIncidencias,
  getDistritos,
  getEstados,
  toggleReaccion,
  createReporte,
} from '../../services/foroService';
import { IncidenciaPreview, Distrito, EstadoIncidencia } from '../../types';
import PostCard from './components/PostCard';
import PostDetailModal from './components/PostDetailModal';
import ImageViewerModal from './components/ImageViewerModal';

export const ForoScreen: React.FC = () => {
  const [posts, setPosts] = useState<IncidenciaPreview[]>([]);
  const [distritos, setDistritos] = useState<Distrito[]>([]);
  const [estados, setEstados] = useState<EstadoIncidencia[]>([]);
  const [selectedDistritoId, setSelectedDistritoId] = useState<number | null>(null);
  const [selectedEstadoId, setSelectedEstadoId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activePostId, setActivePostId] = useState<number | null>(null);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);

  const cargarDatos = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      setError(null);

      const params: Record<string, any> = {};
      if (selectedDistritoId) params.district_id = selectedDistritoId;
      if (selectedEstadoId) params.estado = selectedEstadoId;

      const [incidenciasData, distritosData, estadosData] = await Promise.all([
        previewIncidencias(params),
        distritos.length === 0 ? getDistritos() : Promise.resolve(distritos),
        estados.length === 0 ? getEstados() : Promise.resolve(estados),
      ]);

      setPosts(incidenciasData);
      if (distritos.length === 0) setDistritos(distritosData);
      if (estados.length === 0) setEstados(estadosData);
    } catch (err: any) {
      console.warn('Error cargando incidencias:', err);
      setError('No se pudo conectar con el servidor para cargar las incidencias.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDistritoId, selectedEstadoId, distritos.length, estados.length]);

  useEffect(() => {
    cargarDatos();
  }, [selectedDistritoId, selectedEstadoId]);

  const onRefresh = () => {
    setRefreshing(true);
    cargarDatos(true);
  };

  const handleLike = async (postId: number) => {
    try {
      const res = await toggleReaccion({ incidencia: postId, tipo: 1 });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, reacciones: res.count }
            : p
        )
      );
    } catch (e) {
      Alert.alert('Sesión requerida', 'Debes iniciar sesión para reaccionar a las publicaciones.');
    }
  };

  const handleApoyar = async (postId: number) => {
    try {
      await createReporte(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, reports_count: (p.reports_count || 0) + 1 }
            : p
        )
      );
      Alert.alert('¡Gracias!', 'Has confirmado y apoyado este reporte.');
    } catch (e) {
      Alert.alert('Aviso', 'Ya has apoyado esta incidencia anteriormente.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Foro Ciudadano</Text>
            <Text style={styles.headerSubtitle}>
              Incidencias urbanas y reportes en Arequipa
            </Text>
          </View>
          <View style={styles.headerBadge}>
            <MessageSquare size={16} color="#EA580C" />
            <Text style={styles.headerBadgeText}>{posts.length} reportes</Text>
          </View>
        </View>

        {/* FILTRO DE DISTRITOS (Chips Horizontales) */}
        <View style={styles.filterSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsContainer}
          >
            <TouchableOpacity
              style={[
                styles.chip,
                selectedDistritoId === null && styles.chipActive,
              ]}
              onPress={() => setSelectedDistritoId(null)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedDistritoId === null && styles.chipTextActive,
                ]}
              >
                Todos los distritos
              </Text>
            </TouchableOpacity>

            {distritos.map((d) => {
              const isSelected = selectedDistritoId === d.id;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.chip, isSelected && styles.chipActive]}
                  onPress={() => setSelectedDistritoId(isSelected ? null : d.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                    {d.nombre}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* CONTENIDO PRINCIPAL */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Cargando incidencias ciudadanas...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <AlertTriangle size={44} color="#EF4444" />
            <Text style={styles.errorTitle}>Error al cargar el foro</Text>
            <Text style={styles.errorSubtitle}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => cargarDatos()}>
              <RefreshCw size={16} color="#FFFFFF" />
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={posts}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <PostCard
                post={item}
                onOpen={(p) => setActivePostId(p.id)}
                onLike={handleLike}
                onApoyar={handleApoyar}
                onImagePress={(url) => setFullImageUrl(url)}
              />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#EA580C']} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MessageSquare size={44} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>No hay incidencias registradas</Text>
                <Text style={styles.emptySubtitle}>
                  {selectedDistritoId
                    ? 'No se encontraron reportes para el distrito seleccionado.'
                    : 'Aún no se han reportado incidencias en la ciudad.'}
                </Text>
              </View>
            }
          />
        )}

        {/* MODAL DETALLE DE INCIDENCIA */}
        <PostDetailModal
          postId={activePostId}
          visible={activePostId !== null}
          onClose={() => setActivePostId(null)}
          onPostUpdated={() => cargarDatos(true)}
        />

        {/* VISUALIZADOR DE IMAGEN */}
        <ImageViewerModal
          visible={fullImageUrl !== null}
          imageUrl={fullImageUrl}
          onClose={() => setFullImageUrl(null)}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  headerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  chipsContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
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
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 8,
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default ForoScreen;
