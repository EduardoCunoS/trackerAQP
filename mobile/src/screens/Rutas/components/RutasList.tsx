// mobile/src/screens/Rutas/components/RutasList.tsx
import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { ArrowLeft, Route, Search, ChevronRight, AlertCircle, RefreshCw } from 'lucide-react-native';
import { getRutasEmpresa } from '../../../services/rutasService';
import { Ruta } from '../../../types';

interface RutasListProps {
  empresaId: number;
  empresaNombre?: string;
  onBack: () => void;
  onRutaClick: (rutaId: number, rutaNombre: string, codigo: string) => void;
}

export const RutasList: React.FC<RutasListProps> = ({
  empresaId,
  empresaNombre,
  onBack,
  onRutaClick,
}) => {
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');

  const fetchRutas = async () => {
    try {
      setError(null);
      const data = await getRutasEmpresa(empresaId);
      setRutas(data);
    } catch (err: any) {
      setError(err?.message || 'Error al cargar las rutas de la empresa');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRutas();
  }, [empresaId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRutas();
  };

  const filteredRutas = useMemo(() => {
    if (!searchText.trim()) return rutas;
    const q = searchText.toLowerCase();
    return rutas.filter(
      (r) =>
        r.nombre.toLowerCase().includes(q) ||
        (r.codigo && r.codigo.toLowerCase().includes(q))
    );
  }, [rutas, searchText]);

  const renderRutaCard = ({ item }: { item: Ruta }) => {
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => onRutaClick(item.id, item.nombre, item.codigo)}
      >
        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{item.codigo || 'RUTA'}</Text>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.rutaNombre} numberOfLines={2}>
            {item.nombre}
          </Text>
          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <Route size={13} color="#6B7280" />
              <Text style={styles.detailText}>Recorrido IDA y VUELTA</Text>
            </View>
          </View>
        </View>

        <ChevronRight size={20} color="#9CA3AF" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header con botón Volver */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <ArrowLeft size={20} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>Empresa</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {empresaNombre || 'Rutas Disponibles'}
          </Text>
        </View>
      </View>

      {/* Barra de búsqueda */}
      <View style={styles.searchBar}>
        <Search size={18} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar ruta por código o destino..."
          placeholderTextColor="#9CA3AF"
          value={searchText}
          onChangeText={setSearchText}
          clearButtonMode="while-editing"
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#EA580C" />
          <Text style={styles.loadingText}>Cargando líneas y recorridos...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <AlertCircle size={44} color="#EF4444" />
          <Text style={styles.errorTitle}>Error al cargar rutas</Text>
          <Text style={styles.errorSubtitle}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchRutas}>
            <RefreshCw size={16} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredRutas}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderRutaCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#EA580C']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Route size={40} color="#D1D5DB" />
              <Text style={styles.emptyText}>No hay rutas registradas para esta empresa</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 12,
  },
  backButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#EA580C',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  codeContainer: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2563EB',
  },
  infoContainer: {
    flex: 1,
  },
  rutaNombre: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 20,
    marginBottom: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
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
    paddingTop: 60,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default RutasList;
