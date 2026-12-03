// mobile/src/screens/Reportar/components/StepDetalles.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { CheckCircle2, ChevronRight } from 'lucide-react-native';
import { getDistritos } from '../../../services/foroService';
import { Distrito } from '../../../types';

interface StepDetallesProps {
  initialData: {
    titulo?: string;
    descripcion?: string;
    distritoId?: number;
    distritoNombre?: string;
  };
  onNext: (data: {
    titulo: string;
    descripcion: string;
    distritoId: number;
    distritoNombre: string;
  }) => void;
}

export const StepDetalles: React.FC<StepDetallesProps> = ({ initialData, onNext }) => {
  const [titulo, setTitulo] = useState(initialData.titulo || '');
  const [descripcion, setDescripcion] = useState(initialData.descripcion || '');
  const [distritoId, setDistritoId] = useState<number | null>(initialData.distritoId || null);
  const [distritoNombre, setDistritoNombre] = useState(initialData.distritoNombre || '');
  const [distritos, setDistritos] = useState<Distrito[]>([]);
  const [loadingDistritos, setLoadingDistritos] = useState(false);

  useEffect(() => {
    const fetchDistritos = async () => {
      try {
        setLoadingDistritos(true);
        const data = await getDistritos();
        setDistritos(data);
      } catch (e) {
        console.warn('Error cargando distritos:', e);
      } finally {
        setLoadingDistritos(false);
      }
    };
    fetchDistritos();
  }, []);

  const isValid =
    titulo.trim().length >= 5 &&
    descripcion.trim().length >= 10 &&
    distritoId !== null;

  const handleContinuar = () => {
    if (!isValid || !distritoId) return;
    onNext({
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      distritoId,
      distritoNombre,
    });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* TÍTULO */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Título del incidente</Text>
          {titulo.trim().length >= 5 && <CheckCircle2 size={16} color="#16A34A" />}
        </View>
        <TextInput
          style={styles.input}
          placeholder="Ej: Baches profundos en pista o semáforo averiado"
          placeholderTextColor="#9CA3AF"
          value={titulo}
          onChangeText={setTitulo}
          maxLength={100}
        />
        <View style={styles.charCountRow}>
          <Text style={styles.hintText}>Mínimo 5 caracteres</Text>
          <Text style={[styles.charCount, titulo.trim().length >= 5 && styles.charCountValid]}>
            {titulo.length}/100
          </Text>
        </View>
      </View>

      {/* DESCRIPCIÓN */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Descripción detallada</Text>
          {descripcion.trim().length >= 10 && <CheckCircle2 size={16} color="#16A34A" />}
        </View>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe con precisión qué ocurrió, altura de qué calle o referencias..."
          placeholderTextColor="#9CA3AF"
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        <View style={styles.charCountRow}>
          <Text style={styles.hintText}>Mínimo 10 caracteres</Text>
          <Text
            style={[
              styles.charCount,
              descripcion.trim().length >= 10 && styles.charCountValid,
            ]}
          >
            {descripcion.length} caracteres
          </Text>
        </View>
      </View>

      {/* DISTRITO */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Distrito de Arequipa</Text>
          {distritoId !== null && <CheckCircle2 size={16} color="#16A34A" />}
        </View>
        <Text style={styles.hintText}>Selecciona el distrito donde ocurrió el suceso:</Text>

        {loadingDistritos ? (
          <ActivityIndicator size="small" color="#EA580C" style={{ marginVertical: 12 }} />
        ) : (
          <View style={styles.distritosGrid}>
            {distritos.map((d) => {
              const selected = distritoId === d.id;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.distritoChip, selected && styles.distritoChipActive]}
                  onPress={() => {
                    setDistritoId(d.id);
                    setDistritoNombre(d.nombre);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.distritoChipText,
                      selected && styles.distritoChipTextActive,
                    ]}
                  >
                    {d.nombre}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* BOTÓN CONTINUAR */}
      <TouchableOpacity
        style={[styles.nextButton, !isValid && styles.nextButtonDisabled]}
        onPress={handleContinuar}
        disabled={!isValid}
        activeOpacity={0.8}
      >
        <Text style={styles.nextButtonText}>Continuar a Ubicación</Text>
        <ChevronRight size={18} color="#FFFFFF" />
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
  },
  textArea: {
    minHeight: 100,
  },
  charCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingHorizontal: 4,
  },
  hintText: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 8,
  },
  charCount: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  charCountValid: {
    color: '#16A34A',
    fontWeight: '600',
  },
  distritosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  distritoChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  distritoChipActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  distritoChipText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  distritoChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 10,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  nextButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  nextButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default StepDetalles;
