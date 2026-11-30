// mobile/src/screens/Foro/components/PostCard.tsx
import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import {
  MapPin,
  MessageCircle,
  Users,
  Heart,
  Clock,
  User,
} from 'lucide-react-native';
import { IncidenciaPreview } from '../../../types';
import { timeAgo } from '../../../utils/date';

interface PostCardProps {
  post: IncidenciaPreview;
  onOpen: (post: IncidenciaPreview) => void;
  onApoyar?: (postId: number) => void;
  onLike?: (postId: number) => void;
  onImagePress?: (imageUrl: string) => void;
}

const getEstadoStyle = (estado?: string) => {
  const e = (estado || '').toLowerCase();
  if (e.includes('resuelt') || e.includes('solucionad')) {
    return { bg: '#DCFCE7', text: '#15803D', label: 'Resuelto' };
  }
  if (e.includes('revis') || e.includes('proceso') || e.includes('tramite')) {
    return { bg: '#FEF3C7', text: '#B45309', label: 'En revisión' };
  }
  return { bg: '#EFF6FF', text: '#2563EB', label: 'Activo' };
};

export const PostCard: React.FC<PostCardProps> = ({
  post,
  onOpen,
  onApoyar,
  onLike,
  onImagePress,
}) => {
  const estadoInfo = getEstadoStyle(post.estado);
  const locationLabel = post.direccion || post.distrito || post.ubicacion || 'Arequipa';
  const authorName = post.autor?.first_name || post.autor?.email?.split('@')[0] || 'Ciudadano';

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => onOpen(post)}
    >
      {/* HEADER: Ubicación, Estado y Tiempo */}
      <View style={styles.headerRow}>
        <View style={styles.locationChip}>
          <MapPin size={13} color="#2563EB" />
          <Text style={styles.locationText} numberOfLines={1}>
            {locationLabel}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.estadoBadge, { backgroundColor: estadoInfo.bg }]}>
            <Text style={[styles.estadoText, { color: estadoInfo.text }]}>
              {estadoInfo.label}
            </Text>
          </View>
          <View style={styles.timeContainer}>
            <Clock size={11} color="#9CA3AF" />
            <Text style={styles.timeText}>{timeAgo(post.tiempo)}</Text>
          </View>
        </View>
      </View>

      {/* TÍTULO Y DESCRIPCIÓN */}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {post.titulo}
        </Text>
        {post.descripcion ? (
          <Text style={styles.description} numberOfLines={2}>
            {post.descripcion}
          </Text>
        ) : null}
      </View>

      {/* IMAGEN DE EVIDENCIA (SI EXISTE) */}
      {post.imagen ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            if (onImagePress && post.imagen) {
              onImagePress(post.imagen);
            } else {
              onOpen(post);
            }
          }}
          style={styles.imageContainer}
        >
          <Image
            source={{ uri: post.imagen }}
            style={styles.image}
            resizeMode="cover"
          />
        </TouchableOpacity>
      ) : null}

      {/* FOOTER: Autor y Botones de Interacción */}
      <View style={styles.footer}>
        <View style={styles.authorContainer}>
          {post.autor?.foto ? (
            <Image source={{ uri: post.autor.foto }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <User size={12} color="#6B7280" />
            </View>
          )}
          <Text style={styles.authorName} numberOfLines={1}>
            {authorName}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          {/* Apoyos */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => onApoyar?.(post.id)}
            activeOpacity={0.7}
          >
            <Users size={15} color="#4B5563" />
            <Text style={styles.actionText}>{post.reports_count || 0}</Text>
          </TouchableOpacity>

          {/* Reacciones */}
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => onLike?.(post.id)}
            activeOpacity={0.7}
          >
            <Heart size={15} color="#EF4444" />
            <Text style={styles.actionText}>{post.reacciones || 0}</Text>
          </TouchableOpacity>

          {/* Comentarios */}
          <View style={styles.actionBtn}>
            <MessageCircle size={15} color="#6B7280" />
            <Text style={styles.actionText}>{post.comentarios || 0}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    maxWidth: '55%',
  },
  locationText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  estadoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  estadoText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  body: {
    marginVertical: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
  },
  imageContainer: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    marginTop: 8,
    marginBottom: 4,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '45%',
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  avatarPlaceholder: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
});

export default PostCard;
