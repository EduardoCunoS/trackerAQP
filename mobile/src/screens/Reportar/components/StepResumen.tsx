// mobile/src/screens/Reportar/components/StepResumen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import {
  MapPin,
  FileText,
  Image as ImageIcon,
  Send,
  ArrowLeft,
  CheckCircle,
} from 'lucide-react-native';
import { createIncidencia } from '../../../services/foroService';
import { ImagenAdjunta } from './StepImagenes';

export interface ReporteFinalData {
  titulo: string;
  descripcion: string;
  distritoId: number;
  distritoNombre: string;
  latitud: number;
  longitud: number;
  direccion: string;
  imagenes: ImagenAdjunta[];
}

interface StepResumenProps {
  data: ReporteFinalData;
  onBack: () => void;
  onSuccess: () => void;
}

export const StepResumen: React.FC<StepResumenProps> = ({
  data,
  onBack,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append('titulo', data.titulo);
      fd.append('descripcion', data.descripcion);
      fd.append('distrito', String(data.distritoId));
      fd.append('direccion', data.direccion);
      fd.append('latitud', data.latitud.toFixed(6));
      fd.append('longitud', data.longitud.toFixed(6));

      data.imagenes.forEach((img, idx) => {
        const filename = img.uri.split('/').pop() || `evidencia_${Date.now()}_${idx}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1].toLowerCase()}` : 'image/jpeg';

        fd.append('imagenes', {
          uri: img.uri,
          name: filename,
          type,
        } as any);
      });

      await createIncidencia(fd);
      Alert.alert(
        '¡Reporte Creado!',
        'Tu incidencia ha sido publicada en el foro ciudadano de Arequipa.',
        [{ text: 'Ver en Foro', onPress: onSuccess }]
      );
    } catch (err: any) {
      console.warn('Error al enviar incidencia:', err);
      Alert.alert(
        'Error de Envío',
        'No se pudo registrar la incidencia. Por favor verifica tu conexión y que hayas iniciado sesión.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Revisar y Confirmar Reporte</Text>
      <Text style={styles.subtitle}>
        Verifica que los datos del incidente sean correctos antes de publicarlo.
      </Text>

      {/* TARJETA DE RESUMEN */}
      <View style={styles.card}>
        {/* Título y Distrito */}
        <View style={styles.headerBlock}>
          <View style={styles.distritoBadge}>
            <Text style={styles.distritoBadgeText}>{data.distritoNombre}</Text>
          </View>
          <Text style={styles.reporteTitulo}>{data.titulo}</Text>
        </View>

        {/* Descripción */}
        <View style={styles.infoRow}>
          <FileText size={16} color="#6B7280" style={{ marginTop: 2 }} />
          <Text style={styles.reporteDescripcion}>{data.descripcion}</Text>
        </View>

        {/* Ubicación y GPS */}
        <View style={styles.infoRow}>
          <MapPin size={16} color="#2563EB" style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.direccionText}>{data.direccion}</Text>
            <Text style={styles.gpsText}>
              GPS: {data.latitud.toFixed(5)}, {data.longitud.toFixed(5)}
            </Text>
          </View>
        </View>

        {/* Fotos Adjuntas */}
        <View style={styles.fotosBlock}>
          <View style={styles.fotosHeader}>
            <ImageIcon size={16} color="#EA580C" />
            <Text style={styles.fotosCountText}>
              {data.imagenes.length} {data.imagenes.length === 1 ? 'foto adjunta' : 'fotos adjuntas'}
            </Text>
          </View>

          {data.imagenes.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbScroll}>
              {data.imagenes.map((img, i) => (
                <Image key={i} source={{ uri: img.uri }} style={styles.thumb} />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.sinFotosText}>Sin fotografías adjuntas</Text>
          )}
        </View>
      </View>

      {/* BOTONES DE NAVEGACIÓN */}
      <View style={styles.buttonsRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          disabled={submitting}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color="#4B5563" />
          <Text style={styles.backButtonText}>Atrás</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Send size={18} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Publicar Incidencia</Text>
            </>
          )}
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 20,
    gap: 14,
  },
  headerBlock: {
    gap: 6,
  },
  distritoBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  distritoBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  reporteTitulo: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 24,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  reporteDescripcion: {
    flex: 1,
    fontSize: 13,
    color: '#374151',
    lineHeight: 20,
  },
  direccionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  gpsText: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  fotosBlock: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  fotosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  fotosCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  thumbScroll: {
    flexDirection: 'row',
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  sinFotosText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default StepResumen;
