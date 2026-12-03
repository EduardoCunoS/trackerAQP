// mobile/src/types/index.ts

// --- RUTAS Y TRANSPORTE ---
export interface Empresa {
  id: number;
  nombre: string;
  descripcion?: string;
  color_principal?: string;
  total_rutas?: number;
}

export interface Ruta {
  id: number;
  nombre: string;
  codigo: string;
  empresa: number | Empresa;
  precio?: number;
  frecuencia_minutos?: number;
  total_paradas?: number;
  activa?: boolean;
}

export interface Paradero {
  id?: number;
  nombre: string;
  latitud: number;
  longitud: number;
  es_popular: boolean;
  orden: number;
  distancia_metros?: number;
}

export interface Recorrido {
  id: number;
  sentido: 'IDA' | 'VUELTA';
  color_linea: string;
  grosor_linea: number;
  coordenadas: [number, number][]; // [latitud, longitud]
  paraderos: Paradero[];
}

export interface RutaCompleta {
  codigo: string;
  nombre: string;
  empresa: string;
  recorridos: Recorrido[];
}

export interface Coordenada {
  lat: number;
  lng: number;
}

export interface RutaEncontrada {
  id: number;
  nombre_ruta: string;
  empresa: string;
  sentido: string;
  color: string;
  coordenadas: [number, number][];
  distancia_a_origen: number;
  distancia_a_destino: number;
}

export interface RutaSegmento {
  ruta: RutaEncontrada;
  segmento_coordenadas: [number, number][];
  distancia: number;
}

export interface RutaCombinada {
  id: string;
  tipo: 'combinada';
  rutas: RutaSegmento[];
  distancia_total: number;
  tiempo_estimado_minutos: number;
  punto_transbordo: Coordenada;
  distancia_transbordo?: number;
}

export interface ResultadoBusqueda {
  rutas_directas: RutaEncontrada[];
  rutas_combinadas: RutaCombinada[];
}

// --- FORO E INCIDENCIAS ---
export interface Distrito {
  id: number;
  nombre: string;
  descripcion?: string;
}

export interface EstadoIncidencia {
  id: number;
  nombre: string;
  descripcion?: string;
}

export interface TipoReaccion {
  id: number;
  nombre: string;
  emoji?: string;
  descripcion?: string;
}

export interface IncidenciaImagenItem {
  id?: number;
  url: string;
}

export interface UsuarioMin {
  id?: number;
  email: string;
  first_name?: string;
  last_name?: string;
  foto?: string | null;
}

export interface IncidenciaPreview {
  id: number;
  titulo: string;
  imagen: string | null;
  ubicacion?: string;
  direccion?: string | null;
  distrito?: string | null;
  descripcion?: string;
  autor?: UsuarioMin;
  tiempo?: string;
  comentarios: number;
  reacciones: number;
  estado?: string;
  reports_count?: number;
  primer_reportero?: UsuarioMin | null;
  apoyos_count?: number;
  latitud: number | null;
  longitud: number | null;
}

export interface ComentarioItem {
  id: number;
  author: string;
  avatar: string | null;
  text: string;
  time: string;
  likes: number;
  liked_by_me?: boolean;
  respuestas?: ComentarioItem[];
}

export interface IncidenciaDetalle {
  id: number;
  titulo: string;
  descripcion: string;
  direccion?: string;
  latitud: number | null;
  longitud: number | null;
  distrito: string | null;
  estado: EstadoIncidencia | null;
  imagen: string | null;
  imagenes: IncidenciaImagenItem[];
  autor?: UsuarioMin;
  tiempo: string;
  comentarios: ComentarioItem[];
  reacciones: number;
  reports_count: number;
  primer_reportero?: UsuarioMin | null;
}

// --- USUARIO Y AUTENTICACIÓN ---
export interface Profile {
  telefono: string | null;
  direccion: string | null;
  foto: string | null;
  date_joined?: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
  profile?: Profile;
}

export interface NotificacionItem {
  id: number;
  usuario: UsuarioMin;
  actor?: UsuarioMin;
  mensaje: string;
  incidencia?: IncidenciaPreview;
  leida: boolean;
  fecha_creacion: string;
}
