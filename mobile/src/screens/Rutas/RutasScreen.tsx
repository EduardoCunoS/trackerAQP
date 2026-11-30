// mobile/src/screens/Rutas/RutasScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Navigation } from 'lucide-react-native';
import EmpresasList from './components/EmpresasList';
import RutasList from './components/RutasList';
import RutaDetailMap from './components/RutaDetailMap';
import BuscarRutasModal from './components/BuscarRutasModal';

export const RutasScreen: React.FC = () => {
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<number | null>(null);
  const [selectedEmpresaNombre, setSelectedEmpresaNombre] = useState<string | undefined>(undefined);
  const [selectedRutaId, setSelectedRutaId] = useState<number | null>(null);
  const [showBuscarModal, setShowBuscarModal] = useState(false);

  useEffect(() => {
    const onBackPress = () => {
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
  }, [selectedRutaId, selectedEmpresaId]);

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
        {selectedRutaId !== null ? (
          // 1. Vista de Detalle con Mapa Nativo
          <RutaDetailMap rutaId={selectedRutaId} onBack={handleBackToRutas} />
        ) : selectedEmpresaId !== null ? (
          // 2. Vista de Rutas de la Empresa
          <RutasList
            empresaId={selectedEmpresaId}
            empresaNombre={selectedEmpresaNombre}
            onBack={handleBackToEmpresas}
            onRutaClick={handleRutaClick}
          />
        ) : (
          // 3. Vista de Catálogo de Empresas
          <View style={styles.mainContainer}>
            <View style={styles.header}>
              <View>
                <Text style={styles.headerTitle}>Rutas de Arequipa</Text>
                <Text style={styles.headerSubtitle}>
                  Empresas, recorridos oficiales y paraderos
                </Text>
              </View>
              <TouchableOpacity
                style={styles.buscarBtn}
                onPress={() => setShowBuscarModal(true)}
                activeOpacity={0.8}
              >
                <Navigation size={16} color="#FFFFFF" />
                <Text style={styles.buscarBtnText}>Calcular</Text>
              </TouchableOpacity>
            </View>

            <EmpresasList onEmpresaClick={handleEmpresaClick} />
          </View>
        )}

        {/* Modal de cálculo de rutas directas y combinadas */}
        <BuscarRutasModal
          visible={showBuscarModal}
          onClose={() => setShowBuscarModal(false)}
          onSelectRuta={(id) => {
            setShowBuscarModal(false);
            setSelectedRutaId(id);
          }}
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
    paddingHorizontal: 12,
    paddingVertical: 8,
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
});

export default RutasScreen;
