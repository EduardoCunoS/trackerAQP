// mobile/src/screens/Reportar/components/StepImagenes.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  Image as ImageIcon,
  X,
  ArrowLeft,
  ChevronRight,
  Info,
} from 'lucide-react-native';

export interface ImagenAdjunta {
  uri: string;
  name?: string;
  type?: string;
}

interface StepImagenesProps {
  initialImages: ImagenAdjunta[];
  onBack: () => void;
  onNext: (images: ImagenAdjunta[]) => void;
}

export const StepImagenes: React.FC<StepImagenesProps> = ({
  initialImages,
  onBack,
  onNext,
}) => {
  const [images, setImages] = useState<ImagenAdjunta[]>(initialImages || []);

  const handleTomarFoto = async () => {
    if (images.length >= 5) {
      Alert.alert('Límite alcanzado', 'Puedes adjuntar un máximo de 5 fotografías.');
      return;
    }

    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso denegado',
          'Se necesita acceso a la cámara para tomar fotos de las evidencias.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const newImg: ImagenAdjunta = {
          uri: asset.uri,
          name: asset.fileName || `foto_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        };
        setImages((prev) => [...prev, newImg]);
      }
    } catch (e) {
      console.warn('Error al abrir la cámara:', e);
    }
  };

  const handleSeleccionarGaleria = async () => {
    if (images.length >= 5) {
      Alert.alert('Límite alcanzado', 'Puedes adjuntar un máximo de 5 fotografías.');
      return;
    }

    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso denegado',
          'Se necesita acceso a la galería para seleccionar imágenes de evidencia.'
        );
        return;
      }

      const remainingSlots = 5 - images.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newImgs: ImagenAdjunta[] = result.assets.map((asset, idx) => ({
          uri: asset.uri,
          name: asset.fileName || `galeria_${Date.now()}_${idx}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        }));
        setImages((prev) => [...prev, ...newImgs].slice(0, 5));
      }
    } catch (e) {
      console.warn('Error al abrir la galería:', e);
    }
  };

  const handleEliminarImagen = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleContinuar = () => {
    onNext(images);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Título de Sección */}
      <Text style={styles.title}>Evidencias Fotográficas</Text>
      <Text style={styles.subtitle}>
        Adjunta fotos que muestren con claridad la incidencia (opcional, máximo 5 fotos).
      </Text>

      {/* BOTONES DE ACCIÓN: CÁMARA Y GALERÍA */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={handleTomarFoto}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#EFF6FF' }]}>
            <Camera size={24} color="#2563EB" />
          </View>
          <Text style={styles.actionTitle}>Tomar Foto</Text>
          <Text style={styles.actionSubtitle}>Abrir cámara</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={handleSeleccionarGaleria}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#FFF7ED' }]}>
            <ImageIcon size={24} color="#EA580C" />
          </View>
          <Text style={styles.actionTitle}>Galería</Text>
          <Text style={styles.actionSubtitle}>Elegir del carrete</Text>
        </TouchableOpacity>
      </View>

      {/* PREVISUALIZACIÓN DE FOTOS */}
      {images.length > 0 ? (
        <View style={styles.previewsContainer}>
          <Text style={styles.previewsTitle}>
            Fotos seleccionadas ({images.length}/5)
          </Text>
          <View style={styles.grid}>
            {images.map((img, idx) => (
              <View key={idx} style={styles.imageWrapper}>
                <Image source={{ uri: img.uri }} style={styles.thumbnail} />
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleEliminarImagen(idx)}
                  activeOpacity={0.8}
                >
                  <X size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Info size={20} color="#9CA3AF" />
          <Text style={styles.emptyText}>
            No has agregado fotos aún. Puedes continuar sin fotos si lo prefieres.
          </Text>
        </View>
      )}

      {/* BOTONES DE NAVEGACIÓN */}
      <View style={styles.buttonsRow}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <ArrowLeft size={18} color="#4B5563" />
          <Text style={styles.backButtonText}>Atrás</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.nextButton} onPress={handleContinuar} activeOpacity={0.8}>
          <Text style={styles.nextButtonText}>Revisar y Confirmar</Text>
          <ChevronRight size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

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
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 16,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  actionSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  previewsContainer: {
    marginBottom: 20,
  },
  previewsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  imageWrapper: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F3F4F6',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  deleteButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  emptyText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    gap: 4,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 6,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  nextButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default StepImagenes;
