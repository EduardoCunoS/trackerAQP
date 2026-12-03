// mobile/src/screens/Reportar/ReportarScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { PlusCircle, RotateCcw } from 'lucide-react-native';
import StepDetalles from './components/StepDetalles';
import StepUbicacion from './components/StepUbicacion';
import StepImagenes, { ImagenAdjunta } from './components/StepImagenes';
import StepResumen, { ReporteFinalData } from './components/StepResumen';

const PASOS = [
  { num: 1, label: 'Detalles' },
  { num: 2, label: 'Ubicación' },
  { num: 3, label: 'Fotos' },
  { num: 4, label: 'Confirmar' },
];

export const ReportarScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [currentStep, setCurrentStep] = useState(1);

  useEffect(() => {
    const onBackPress = () => {
      if (currentStep > 1) {
        setCurrentStep((s) => s - 1);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [currentStep]);

  // Estado consolidado del reporte
  const [formData, setFormData] = useState<{
    titulo: string;
    descripcion: string;
    distritoId: number;
    distritoNombre: string;
    latitud: number;
    longitud: number;
    direccion: string;
    imagenes: ImagenAdjunta[];
  }>({
    titulo: '',
    descripcion: '',
    distritoId: 0,
    distritoNombre: '',
    latitud: -16.40904,
    longitud: -71.53745,
    direccion: '',
    imagenes: [],
  });

  const resetForm = () => {
    setCurrentStep(1);
    setFormData({
      titulo: '',
      descripcion: '',
      distritoId: 0,
      distritoNombre: '',
      latitud: -16.40904,
      longitud: -71.53745,
      direccion: '',
      imagenes: [],
    });
  };

  const handleSuccess = () => {
    resetForm();
    navigation.navigate('ForoTab');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <PlusCircle size={20} color="#EA580C" />
            <Text style={styles.headerTitle}>Reportar Incidente</Text>
          </View>
          {currentStep > 1 && (
            <TouchableOpacity onPress={resetForm} style={styles.resetBtn}>
              <RotateCcw size={14} color="#6B7280" />
              <Text style={styles.resetBtnText}>Reiniciar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* INDICADOR DE PASOS / BARRA DE PROGRESO */}
        <View style={styles.stepsBar}>
          {PASOS.map((p, idx) => {
            const isActive = currentStep === p.num;
            const isCompleted = currentStep > p.num;

            return (
              <React.Fragment key={p.num}>
                <View style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      isActive && styles.stepCircleActive,
                      isCompleted && styles.stepCircleCompleted,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepNum,
                        (isActive || isCompleted) && styles.stepNumActive,
                      ]}
                    >
                      {isCompleted ? '✓' : p.num}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      (isActive || isCompleted) && styles.stepLabelActive,
                    ]}
                  >
                    {p.label}
                  </Text>
                </View>
                {idx < PASOS.length - 1 && (
                  <View
                    style={[
                      styles.stepLine,
                      isCompleted && styles.stepLineCompleted,
                    ]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        {/* CONTENIDO DEL PASO ACTIVO */}
        <View style={styles.content}>
          {currentStep === 1 && (
            <StepDetalles
              initialData={{
                titulo: formData.titulo,
                descripcion: formData.descripcion,
                distritoId: formData.distritoId || undefined,
                distritoNombre: formData.distritoNombre || undefined,
              }}
              onNext={(detalles) => {
                setFormData((prev) => ({ ...prev, ...detalles }));
                setCurrentStep(2);
              }}
            />
          )}

          {currentStep === 2 && (
            <StepUbicacion
              initialData={{
                latitud: formData.latitud,
                longitud: formData.longitud,
                direccion: formData.direccion,
              }}
              distritoNombre={formData.distritoNombre}
              onBack={() => setCurrentStep(1)}
              onNext={(ubicacion) => {
                setFormData((prev) => ({ ...prev, ...ubicacion }));
                setCurrentStep(3);
              }}
            />
          )}

          {currentStep === 3 && (
            <StepImagenes
              initialImages={formData.imagenes}
              onBack={() => setCurrentStep(2)}
              onNext={(imgs) => {
                setFormData((prev) => ({ ...prev, imagenes: imgs }));
                setCurrentStep(4);
              }}
            />
          )}

          {currentStep === 4 && (
            <StepResumen
              data={formData as ReporteFinalData}
              onBack={() => setCurrentStep(3)}
              onSuccess={handleSuccess}
            />
          )}
        </View>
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
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  resetBtnText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  stepsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  stepCircleCompleted: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#111827',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
    marginHorizontal: 4,
  },
  stepLineCompleted: {
    backgroundColor: '#16A34A',
  },
  content: {
    flex: 1,
  },
});

export default ReportarScreen;
