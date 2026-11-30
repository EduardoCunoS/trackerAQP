// mobile/src/screens/Perfil/PerfilScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  User,
  Mail,
  Phone,
  Calendar,
  LogOut,
  Edit3,
  LogIn,
  UserPlus,
  ShieldAlert,
  MapPin,
  Clock,
  Heart,
  MessageCircle,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import {
  getMyAuthoredIncidencias,
  getMySupportedIncidencias,
} from '../../services/authService';
import AuthFormModal from './components/AuthFormModal';
import EditarPerfilModal from './components/EditarPerfilModal';
import { formatDateShort, timeAgo } from '../../utils/date';

export const PerfilScreen: React.FC = () => {
  const { user, loading: authLoading, isAuthenticated, signOut } = useAuth();

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [editModalVisible, setEditModalVisible] = useState(false);

  const [tab, setTab] = useState<'creados' | 'apoyados'>('creados');
  const [misReportes, setMisReportes] = useState<any[]>([]);
  const [reportesApoyados, setReportesApoyados] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const cargarPublicaciones = async () => {
    if (!isAuthenticated) return;
    try {
      setLoadingPosts(true);
      const [creadosRes, apoyadosRes] = await Promise.all([
        getMyAuthoredIncidencias(),
        getMySupportedIncidencias(),
      ]);
      setMisReportes(creadosRes.results || (Array.isArray(creadosRes) ? creadosRes : []));
      setReportesApoyados(apoyadosRes.results || (Array.isArray(apoyadosRes) ? apoyadosRes : []));
    } catch (e) {
      console.warn('Error cargando reportes del usuario:', e);
    } finally {
      setLoadingPosts(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      cargarPublicaciones();
    }
  }, [isAuthenticated]);

  const onRefresh = () => {
    setRefreshing(true);
    cargarPublicaciones();
  };

  const handleCerrarSesion = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro de que deseas salir de tu cuenta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir', style: 'destructive', onPress: () => signOut() },
      ]
    );
  };

  if (authLoading) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#EA580C" />
      </SafeAreaView>
    );
  }

  // VISTA CUANDO EL USUARIO NO HA INICIADO SESIÓN
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar style="dark" />
        <View style={styles.guestContainer}>
          <View style={styles.guestIconCircle}>
            <User size={48} color="#EA580C" />
          </View>
          <Text style={styles.guestTitle}>Bienvenido a aqpTracker</Text>
          <Text style={styles.guestSubtitle}>
            Inicia sesión o regístrate para reportar incidencias en tu distrito, apoyar reportes de
            otros ciudadanos y gestionar tu perfil.
          </Text>

          <View style={styles.guestActions}>
            <TouchableOpacity
              style={styles.guestPrimaryBtn}
              onPress={() => {
                setAuthModalMode('login');
                setAuthModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <LogIn size={18} color="#FFFFFF" />
              <Text style={styles.guestPrimaryBtnText}>Iniciar Sesión</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestSecondaryBtn}
              onPress={() => {
                setAuthModalMode('register');
                setAuthModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <UserPlus size={18} color="#EA580C" />
              <Text style={styles.guestSecondaryBtnText}>Crear Nueva Cuenta</Text>
            </TouchableOpacity>
          </View>

          <AuthFormModal
            visible={authModalVisible}
            initialMode={authModalMode}
            onClose={() => setAuthModalVisible(false)}
            onSuccess={() => cargarPublicaciones()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const postsMostrados = tab === 'creados' ? misReportes : reportesApoyados;
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Ciudadano';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* HEADER DE PERFIL */}
        <View style={styles.profileHeaderCard}>
          <View style={styles.userInfoRow}>
            {user?.foto ? (
              <Image source={{ uri: user.foto }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <User size={34} color="#9CA3AF" />
              </View>
            )}

            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {fullName}
              </Text>
              <View style={styles.metaRow}>
                <Mail size={12} color="#6B7280" />
                <Text style={styles.metaText} numberOfLines={1}>
                  {user?.email}
                </Text>
              </View>
              {user?.telefono && (
                <View style={styles.metaRow}>
                  <Phone size={12} color="#6B7280" />
                  <Text style={styles.metaText}>{user.telefono}</Text>
                </View>
              )}
            </View>
          </View>

          {/* BOTONES DE EDICIÓN Y LOGOUT */}
          <View style={styles.profileActionButtons}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setEditModalVisible(true)}
              activeOpacity={0.8}
            >
              <Edit3 size={14} color="#1F2937" />
              <Text style={styles.editBtnText}>Editar Perfil</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleCerrarSesion}
              activeOpacity={0.8}
            >
              <LogOut size={14} color="#EF4444" />
              <Text style={styles.logoutBtnText}>Salir</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* TABS: MIS REPORTES vs REPORTES APOYADOS */}
        <View style={styles.tabsHeader}>
          <TouchableOpacity
            style={[styles.tabItem, tab === 'creados' && styles.tabItemActive]}
            onPress={() => setTab('creados')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, tab === 'creados' && styles.tabTextActive]}>
              Mis Reportes ({misReportes.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, tab === 'apoyados' && styles.tabItemActive]}
            onPress={() => setTab('apoyados')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, tab === 'apoyados' && styles.tabTextActive]}>
              Apoyados ({reportesApoyados.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* LISTA DE REPORTES */}
        {loadingPosts && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#EA580C" />
          </View>
        ) : (
          <FlatList
            data={postsMostrados}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.postsListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#EA580C']} />
            }
            renderItem={({ item }) => (
              <View style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <View style={styles.distritoTag}>
                    <Text style={styles.distritoTagText}>
                      {item.distrito || item.distrito_nombre || 'Arequipa'}
                    </Text>
                  </View>
                  <Text style={styles.reportTime}>
                    {timeAgo(item.fecha_creacion || item.fecha_reporte)}
                  </Text>
                </View>

                <Text style={styles.reportTitle} numberOfLines={2}>
                  {item.titulo || item.nombre}
                </Text>

                {item.direccion ? (
                  <View style={styles.addressRow}>
                    <MapPin size={12} color="#6B7280" />
                    <Text style={styles.addressText} numberOfLines={1}>
                      {item.direccion}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.reportStats}>
                  <View style={styles.statItem}>
                    <Heart size={13} color="#EF4444" />
                    <Text style={styles.statText}>{item.reacciones_count || 0} reacciones</Text>
                  </View>
                  <View style={styles.statItem}>
                    <MessageCircle size={13} color="#6B7280" />
                    <Text style={styles.statText}>{item.comentarios_count || 0} comentarios</Text>
                  </View>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <ShieldAlert size={38} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>
                  {tab === 'creados'
                    ? 'No has publicado ninguna incidencia aún.'
                    : 'Aún no has apoyado ningún reporte ciudadano.'}
                </Text>
              </View>
            }
          />
        )}

        {/* MODAL DE EDICIÓN */}
        <EditarPerfilModal
          visible={editModalVisible}
          onClose={() => setEditModalVisible(false)}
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
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  guestIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  guestTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 26,
  },
  guestActions: {
    width: '100%',
    gap: 12,
  },
  guestPrimaryBtn: {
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
  guestPrimaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  guestSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  guestSecondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EA580C',
  },
  profileHeaderCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  profileActionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 4,
  },
  logoutBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EF4444',
  },
  tabsHeader: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#EA580C',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  postsListContent: {
    padding: 16,
    paddingBottom: 30,
    gap: 12,
  },
  reportCard: {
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
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  distritoTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  distritoTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  reportTime: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  reportTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  addressText: {
    fontSize: 12,
    color: '#6B7280',
  },
  reportStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 11,
    color: '#6B7280',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default PerfilScreen;
