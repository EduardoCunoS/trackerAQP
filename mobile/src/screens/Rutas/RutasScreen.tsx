// mobile/src/screens/Rutas/RutasScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Navigation, MapPin, ChevronRight } from 'lucide-react-native';
import EmpresasList from './components/EmpresasList';
import RutasList from './components/RutasList';
import RutaDetailMap from './components/RutaDetailMap';
import BuscarRutasModal from './components/BuscarRutasModal';

export const RutasScreen: React.FC = () => {
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<number | null>(null);
  const [selectedEmpresaNombre, setSelectedEmpresaNombre] = useState<string | undefined>(undefined);
  const [selectedRutaId, setSelectedRutaId] = useState<number | null>(null);
  const [showBuscarRutas, setShowBuscarRutas] = useState(false);

  useEffect(() => {
    const onBackPress = () => {
      if (showBuscarRutas) {
        setShowBuscarRutas(false);
        return true;
      }
      if (selectedRutaId !== null) {
        setSelectedRutaId(null);
        return true;
      }
      if (selectedEmpresaId !== null) {
        setSelectedEmpresaId(null);
        setSelectedEmpresaNombre(undefined);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [showBuscarRutas, selectedRutaId, selectedEmpresaId]);

  const handleEmpresaClick = (empresaId: number, empresaNombre: string) => {
    setSelectedEmpresaId(empresaId);
    setSelectedEmpresaNombre(empresaNombre);
    setSelectedRutaId(null);
  };

  const handleRutaClick = (rutaId: number) => {
    setSelectedRutaId(rutaId);
  };

  const handleBackToEmpresas = () => {
    setSelectedEmpresaId(null);
    setSelectedEmpresaNombre(undefined);
    setSelectedRutaId(null);
  };

  const handleBackToRutas = () => {
    setSelectedRutaId(null);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {showBuscarRutas ? (
          // 1. Buscador Interactivo de Rutas en Mapa (Origen A -> Destino B)
          <BuscarRutasModal
            visible={showBuscarRutas}
            onClose={() => setShowBuscarRutas(false)}
          />
        ) : selectedRutaId !== null ? (
          // 2. Vista de Detalle de una Ruta con Mapa Nativo
          <RutaDetailMap rutaId={selectedRutaId} onBack={handleBackToRutas} />
        ) : selectedEmpresaId !== null ? (
          // 3. Vista de Rutas de la Empresa
          <RutasList
            empresaId={selectedEmpresaId}
            empresaNombre={selectedEmpresaNombre}
            onBack={handleBackToEmpresas}
            onRutaClick={handleRutaClick}
          />
        ) : (
          // 4. Vista Principal: Acceso a Buscador en Mapa + Catálogo de Empresas
          <View style={styles.mainContainer}>
            <View style={styles.header}>
              <View style={styles.headerTextCol}>
                <Text style={styles.headerTitle}>Rutas de Arequipa</Text>
                <Text style={styles.headerSubtitle}>
                  Empresas, recorridos oficiales y buscador
                </Text>
              </View>
              <TouchableOpacity
                style={styles.buscarBtn}
                onPress={() => setShowBuscarRutas(true)}
                activeOpacity={0.85}
              >
                <Navigation size={15} color="#FFFFFF" />
                <Text style={styles.buscarBtnText}>Buscar Ruta</Text>
              </TouchableOpacity>
            </View>

            {/* Tarjeta de acceso rápido al buscador interactivo en mapa */}
            <TouchableOpacity
              style={styles.mapFinderBanner}
              onPress={() => setShowBuscarRutas(true)}
              activeOpacity={0.88}
            >
              <View style={styles.bannerIconBox}>
                <MapPin size={22} color="#EA580C" />
              </View>
              <View style={styles.bannerInfo}>
                <Text style={styles.bannerTitle}>Encuentra tu ruta ideal en el mapa</Text>
                <Text style={styles.bannerDesc}>
                  Marca cualquier punto de inicio y fin para ver qué combi tomar
                </Text>
              </View>
              <ChevronRight size={20} color="#EA580C" />
            </TouchableOpacity>

            <EmpresasList onEmpresaClick={handleEmpresaClick} />
          </View>
        )}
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
  mainContainer: {
    flex: 1,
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
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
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
  buscarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EA580C',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  buscarBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mapFinderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 12,
  },
  bannerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerInfo: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#9A3412',
  },
  bannerDesc: {
    fontSize: 11.5,
    color: '#C2410C',
    marginTop: 2,
  },
});

export default RutasScreen;
