// mobile/src/screens/Rutas/components/EmpresasList.tsx
import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Bus, Search, ChevronRight, AlertCircle, RefreshCw } from 'lucide-react-native';
import { getEmpresas } from '../../../services/rutasService';
import { Empresa } from '../../../types';

// Mapeo de logos locales
const LOGOS: Record<string, any> = {
  cotum: require('../../../../assets/ImagenesRutaBuses/Cotum/logo.png'),
  transcayma: require('../../../../assets/ImagenesRutaBuses/TransCayma/logo.png'),
  buscharacato: require('../../../../assets/ImagenesRutaBuses/BusCharacato/logo.png'),
  unionaqp: require('../../../../assets/ImagenesRutaBuses/UnionAqp/logo.png'),
};

const getEmpresaLogo = (nombre: string) => {
  const key = nombre.toLowerCase().replace(/[\s_-]/g, '');
  for (const mapKey of Object.keys(LOGOS)) {
    if (key.includes(mapKey)) {
      return LOGOS[mapKey];
    }
  }
  return LOGOS.cotum;
};

interface EmpresasListProps {
  onEmpresaClick: (empresaId: number, empresaNombre: string) => void;
}

export const EmpresasList: React.FC<EmpresasListProps> = ({ onEmpresaClick }) => {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');

  const fetchEmpresas = async () => {
    try {
      setError(null);
      const data = await getEmpresas();
      setEmpresas(data);
    } catch (err: any) {
      setError(err?.message || 'Error al conectar con el servidor');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEmpresas();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchEmpresas();
  };

  const filteredEmpresas = useMemo(() => {
    if (!searchText.trim()) return empresas;
    const q = searchText.toLowerCase();
    return empresas.filter(
      (e) =>
        e.nombre.toLowerCase().includes(q) ||
        (e.descripcion && e.descripcion.toLowerCase().includes(q))
    );
  }, [empresas, searchText]);

  const renderEmpresaCard = ({ item }: { item: Empresa }) => {
    const logoSource = getEmpresaLogo(item.nombre);
    const accentColor = item.color_principal || '#EA580C';

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => onEmpresaClick(item.id, item.nombre)}
      >
        <View style={[styles.colorStripe, { backgroundColor: accentColor }]} />
        <View style={styles.cardContent}>
          <View style={styles.logoContainer}>
            <Image source={logoSource} style={styles.logo} resizeMode="contain" />
          </View>
          <View style={styles.infoContainer}>
            <Text style={styles.empresaNombre} numberOfLines={1}>
              {item.nombre}
            </Text>
            <Text style={styles.empresaDescripcion} numberOfLines={2}>
              {item.descripcion || 'Empresa de transporte urbano de Arequipa'}
            </Text>
            {item.total_rutas !== undefined && (
              <View style={styles.badge}>
                <Bus size={12} color="#4B5563" />
                <Text style={styles.badgeText}>{item.total_rutas} rutas</Text>
              </View>
            )}
          </View>
          <ChevronRight size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#EA580C" />
        <Text style={styles.loadingText}>Cargando empresas de transporte...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <AlertCircle size={44} color="#EF4444" />
        <Text style={styles.errorTitle}>No se pudieron cargar las empresas</Text>
        <Text style={styles.errorSubtitle}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchEmpresas}>
          <RefreshCw size={16} color="#FFFFFF" />
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Buscador */}
      <View style={styles.searchBar}>
        <Search size={18} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar empresa (Cotum, TransCayma...)"
          placeholderTextColor="#9CA3AF"
          value={searchText}
          onChangeText={setSearchText}
          clearButtonMode="while-editing"
        />
      </View>

      <FlatList
        data={filteredEmpresas}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderEmpresaCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#EA580C']} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Bus size={40} color="#D1D5DB" />
            <Text style={styles.emptyText}>No se encontraron empresas</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
  },
  colorStripe: {
    width: 6,
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  logoContainer: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 44,
    height: 44,
  },
  infoContainer: {
    flex: 1,
  },
  empresaNombre: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  empresaDescripcion: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '500',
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
  },
});

export default EmpresasList;
