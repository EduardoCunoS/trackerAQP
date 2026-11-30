// mobile/src/screens/Foro/components/PostDetailModal.tsx
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  X,
  MapPin,
  Heart,
  Users,
  MessageCircle,
  Send,
  User,
  Clock,
  CheckCircle2,
} from 'lucide-react-native';
import {
  getIncidenciaModal,
  addComentario,
  toggleReaccion,
  createReporte,
} from '../../../services/foroService';
import { IncidenciaDetalle, ComentarioItem } from '../../../types';
import { timeAgo, formatDateTime } from '../../../utils/date';
import ImageViewerModal from './ImageViewerModal';

interface PostDetailModalProps {
  postId: number | null;
  visible: boolean;
  onClose: () => void;
  onPostUpdated?: () => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  postId,
  visible,
  onClose,
  onPostUpdated,
}) => {
  const [detalle, setDetalle] = useState<IncidenciaDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [nuevoComentario, setNuevoComentario] = useState('');
  const [enviandoComentario, setEnviandoComentario] = useState(false);
  const [apoyado, setApoyado] = useState(false);
  const [reaccionado, setReaccionado] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (visible && postId) {
      cargarDetalle();
    } else {
      setDetalle(null);
      setApoyado(false);
      setReaccionado(false);
    }
  }, [visible, postId]);

  const cargarDetalle = async () => {
    if (!postId) return;
    try {
      setLoading(true);
      const data = await getIncidenciaModal(postId);
      setDetalle(data);
    } catch (err: any) {
      console.warn('Error cargando detalle de incidencia:', err);
      Alert.alert('Error', 'No se pudo cargar la información completa del reporte.');
    } finally {
      setLoading(false);
    }
  };

  const handleEnviarComentario = async () => {
    if (!postId || !nuevoComentario.trim()) return;
    try {
      setEnviandoComentario(true);
      await addComentario(postId, nuevoComentario.trim());
      setNuevoComentario('');
      await cargarDetalle();
      onPostUpdated?.();
    } catch (err: any) {
      Alert.alert('Error', 'No se pudo publicar el comentario. Revisa tu sesión.');
    } finally {
      setEnviandoComentario(false);
    }
  };

  const handleApoyar = async () => {
    if (!postId || apoyado) return;
    try {
      await createReporte(postId);
      setApoyado(true);
      if (detalle) {
        setDetalle({
          ...detalle,
          reports_count: (detalle.reports_count || 0) + 1,
        });
      }
      onPostUpdated?.();
    } catch (err: any) {
      Alert.alert('Aviso', 'Ya has confirmado o apoyado este reporte anteriormente.');
      setApoyado(true);
    }
  };

  const handleToggleReaccion = async () => {
    if (!postId) return;
    try {
      // Default tipo 1 = "Me gusta"
      const res = await toggleReaccion({ incidencia: postId, tipo: 1 });
      setReaccionado(res.created ?? !reaccionado);
      if (detalle) {
        setDetalle({
          ...detalle,
          reacciones: res.count,
        });
      }
      onPostUpdated?.();
    } catch (err) {
      Alert.alert('Sesión requerida', 'Inicia sesión para reaccionar a los reportes.');
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* HEADER MODAL */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <X size={22} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Detalle del Reporte
          </Text>
          <View style={{ width: 36 }} />
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Cargando evidencia y comentarios...</Text>
          </View>
        ) : detalle ? (
          <>
            <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
              {/* AUTOR Y TIEMPO */}
              <View style={styles.authorRow}>
                {detalle.autor?.foto ? (
                  <Image source={{ uri: detalle.autor.foto }} style={styles.authorAvatar} />
                ) : (
                  <View style={styles.authorAvatarPlaceholder}>
                    <User size={16} color="#6B7280" />
                  </View>
                )}
                <View style={styles.authorInfo}>
                  <Text style={styles.authorName}>
                    {detalle.autor?.first_name || detalle.autor?.email || 'Ciudadano de Arequipa'}
                  </Text>
                  <Text style={styles.timeLabel}>{formatDateTime(detalle.tiempo)}</Text>
                </View>
                {detalle.estado?.nombre && (
                  <View style={styles.estadoBadge}>
                    <Text style={styles.estadoBadgeText}>{detalle.estado.nombre}</Text>
                  </View>
                )}
              </View>

              {/* TÍTULO Y DESCRIPCIÓN */}
              <Text style={styles.titulo}>{detalle.titulo}</Text>
              <Text style={styles.descripcion}>{detalle.descripcion}</Text>

              {/* UBICACIÓN */}
              <View style={styles.ubicacionCard}>
                <MapPin size={16} color="#2563EB" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.ubicacionTitulo}>Ubicación reportada</Text>
                  <Text style={styles.ubicacionTexto}>
                    {detalle.direccion || detalle.distrito || 'Sin dirección específica'}
                  </Text>
                </View>
              </View>

              {/* GALERÍA DE IMÁGENES */}
              {detalle.imagenes && detalle.imagenes.length > 0 ? (
                <View style={styles.galleryContainer}>
                  <Text style={styles.sectionTitle}>Evidencias fotográficas</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.galleryScroll}>
                    {detalle.imagenes.map((img, idx) => (
                      <TouchableOpacity
                        key={idx}
                        activeOpacity={0.9}
                        onPress={() => setSelectedImage(img.url)}
                        style={styles.galleryImageWrapper}
                      >
                        <Image source={{ uri: img.url }} style={styles.galleryImage} resizeMode="cover" />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : detalle.imagen ? (
                <View style={styles.galleryContainer}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => setSelectedImage(detalle.imagen)}
                    style={[styles.galleryImageWrapper, { width: '100%', height: 220 }]}
                  >
                    <Image source={{ uri: detalle.imagen }} style={styles.galleryImage} resizeMode="cover" />
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* BOTONES DE ACCIÓN (Apoyar y Reaccionar) */}
              <View style={styles.actionsBar}>
                <TouchableOpacity
                  style={[styles.actionButton, apoyado && styles.actionButtonActive]}
                  onPress={handleApoyar}
                  activeOpacity={0.8}
                >
                  <Users size={18} color={apoyado ? '#FFFFFF' : '#4B5563'} />
                  <Text style={[styles.actionButtonText, apoyado && styles.actionButtonTextActive]}>
                    {apoyado ? '¡Apoyado!' : 'Apoyar'} ({detalle.reports_count || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, reaccionado && styles.actionButtonLikeActive]}
                  onPress={handleToggleReaccion}
                  activeOpacity={0.8}
                >
                  <Heart
                    size={18}
                    color={reaccionado ? '#EF4444' : '#4B5563'}
                    fill={reaccionado ? '#EF4444' : 'none'}
                  />
                  <Text
                    style={[styles.actionButtonText, reaccionado && { color: '#EF4444', fontWeight: '700' }]}
                  >
                    Me gusta ({detalle.reacciones || 0})
                  </Text>
                </TouchableOpacity>
              </View>

              {/* SECCIÓN DE COMENTARIOS */}
              <View style={styles.commentsSection}>
                <View style={styles.commentsHeader}>
                  <MessageCircle size={18} color="#111827" />
                  <Text style={styles.sectionTitle}>
                    Comentarios ({detalle.comentarios?.length || 0})
                  </Text>
                </View>

                {detalle.comentarios && detalle.comentarios.length > 0 ? (
                  detalle.comentarios.map((c) => (
                    <View key={c.id} style={styles.commentItem}>
                      {c.avatar ? (
                        <Image source={{ uri: c.avatar }} style={styles.commentAvatar} />
                      ) : (
                        <View style={styles.commentAvatarPlaceholder}>
                          <User size={14} color="#6B7280" />
                        </View>
                      )}
                      <View style={styles.commentContent}>
                        <View style={styles.commentAuthorRow}>
                          <Text style={styles.commentAuthor}>{c.author}</Text>
                          <Text style={styles.commentTime}>{timeAgo(c.time)}</Text>
                        </View>
                        <Text style={styles.commentText}>{c.text}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noCommentsText}>
                    Aún no hay comentarios. Sé el primero en aportar información sobre esta incidencia.
                  </Text>
                )}
              </View>
            </ScrollView>

            {/* INPUT INFERIOR PARA AGREGAR COMENTARIO */}
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Escribe un comentario..."
                placeholderTextColor="#9CA3AF"
                value={nuevoComentario}
                onChangeText={setNuevoComentario}
                multiline
              />
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  !nuevoComentario.trim() && { backgroundColor: '#E5E7EB' },
                ]}
                onPress={handleEnviarComentario}
                disabled={enviandoComentario || !nuevoComentario.trim()}
                activeOpacity={0.8}
              >
                {enviandoComentario ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={18} color={nuevoComentario.trim() ? '#FFFFFF' : '#9CA3AF'} />
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : null}

        {/* VISUALIZADOR DE IMAGEN EN PANTALLA COMPLETA */}
        <ImageViewerModal
          visible={!!selectedImage}
          imageUrl={selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  scrollArea: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  authorAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 10,
  },
  authorAvatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  timeLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 1,
  },
  estadoBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  estadoBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  titulo: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 26,
    marginBottom: 8,
  },
  descripcion: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 14,
  },
  ubicacionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  ubicacionTitulo: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  ubicacionTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginTop: 1,
  },
  galleryContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  galleryScroll: {
    flexDirection: 'row',
  },
  galleryImageWrapper: {
    width: 220,
    height: 150,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    marginRight: 10,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  actionsBar: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  actionButtonActive: {
    backgroundColor: '#EA580C',
  },
  actionButtonLikeActive: {
    backgroundColor: '#FEE2E2',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  actionButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  commentsSection: {
    paddingBottom: 30,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  commentItem: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 12,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  commentAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentContent: {
    flex: 1,
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  commentTime: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  commentText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  noCommentsText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontStyle: 'italic',
    paddingVertical: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 90,
    color: '#111827',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
});

export default PostDetailModal;
