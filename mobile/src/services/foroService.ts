// mobile/src/services/foroService.ts
import api from '../api/axios';
import {
  IncidenciaPreview,
  IncidenciaDetalle,
  Distrito,
  EstadoIncidencia,
  TipoReaccion,
} from '../types';

export async function searchIncidencias(params?: Record<string, any>): Promise<any[]> {
  const res = await api.get('/api/foro/incidencias/', { params });
  const data = res.data;
  if (Array.isArray(data)) return data;
  return data.results ?? [];
}

export async function createIncidencia(formData: FormData): Promise<any> {
  const res = await api.post('/api/foro/incidencias/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function previewIncidencias(params?: Record<string, any>): Promise<IncidenciaPreview[]> {
  const res = await api.get('/api/foro/incidencias_preview/', { params });
  const data = res.data || [];

  const normalize = (item: any): IncidenciaPreview => {
    const estadoRaw = item.estado || '';
    const estado =
      typeof estadoRaw === 'string'
        ? estadoRaw.charAt(0).toUpperCase() + estadoRaw.slice(1)
        : estadoRaw;

    const direccionText = item.direccion || null;
    const ubicacionValue = direccionText || item.distrito || undefined;

    return {
      id: item.id,
      titulo: item.titulo,
      imagen: item.imagen || null,
      ubicacion: ubicacionValue,
      direccion: direccionText,
      distrito: item.distrito || null,
      descripcion: item.descripcion || undefined,
      autor: item.usuario || undefined,
      tiempo: item.fecha_creacion || undefined,
      comentarios: item.comentarios_count ?? item.comentarios ?? 0,
      reacciones: item.reacciones_count ?? item.reacciones ?? 0,
      estado: estado || undefined,
      reports_count: item.reports_count ?? 0,
      primer_reportero: item.primer_reportero ?? null,
      apoyos_count: item.apoyos_count ?? undefined,
      latitud: item.latitud !== undefined ? (item.latitud ? Number(item.latitud) : null) : null,
      longitud: item.longitud !== undefined ? (item.longitud ? Number(item.longitud) : null) : null,
    };
  };

  if (Array.isArray(data)) return data.map(normalize);
  if (Array.isArray(data.results)) return data.results.map(normalize);
  return [];
}

export async function getIncidenciaModal(id: number): Promise<IncidenciaDetalle> {
  const res = await api.get(`/api/foro/incidencias_modal/${id}/`);
  return res.data as IncidenciaDetalle;
}

export async function getDistritos(): Promise<Distrito[]> {
  const res = await api.get('/api/foro/distritos/');
  return Array.isArray(res.data) ? res.data : (res.data.results ?? []);
}

export async function getEstados(): Promise<EstadoIncidencia[]> {
  const res = await api.get('/api/foro/estados/');
  return Array.isArray(res.data) ? res.data : (res.data.results ?? []);
}

export async function listTipoReacciones(): Promise<TipoReaccion[]> {
  const res = await api.get('/api/foro/tiporeacciones/');
  return Array.isArray(res.data) ? res.data : (res.data.results ?? []);
}

export async function toggleReaccion(payload: {
  incidencia?: number;
  comentario?: number;
  tipo: number;
}): Promise<{ created?: boolean; deleted?: boolean; count: number; liked_by_me?: boolean }> {
  const res = await api.post('/api/foro/reacciones/toggle/', payload);
  return res.data;
}

export async function createReporte(incidenciaId: number): Promise<any> {
  const payload = { incidencia_id: incidenciaId };
  const res = await api.post('/api/foro/reportes/', payload);
  return res.data;
}

export async function addComentario(incidenciaId: number, contenido: string, respuestaA?: number): Promise<any> {
  const payload: any = {
    incidencia: incidenciaId,
    contenido,
  };
  if (respuestaA) {
    payload.respuesta_a = respuestaA;
  }
  const res = await api.post('/api/foro/comentarios/', payload);
  return res.data;
}

export default {
  searchIncidencias,
  createIncidencia,
  previewIncidencias,
  getIncidenciaModal,
  getDistritos,
  getEstados,
  listTipoReacciones,
  toggleReaccion,
  createReporte,
  addComentario,
};
