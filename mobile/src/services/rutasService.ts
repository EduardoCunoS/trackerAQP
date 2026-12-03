// mobile/src/services/rutasService.ts
import api from '../api/axios';
import { Empresa, Ruta, RutaCompleta, Recorrido } from '../types';

export const getEmpresas = async (): Promise<Empresa[]> => {
  const response = await api.get<Empresa[]>('/api/rutas/empresas/');
  return response.data;
};

export const getRutasEmpresa = async (empresaId: number): Promise<Ruta[]> => {
  const response = await api.get<Ruta[]>(`/api/rutas/empresas/${empresaId}/rutas/`);
  return response.data;
};

export const getRutaCompleta = async (rutaId: number): Promise<RutaCompleta> => {
  const response = await api.get<RutaCompleta>(`/api/rutas/ruta/${rutaId}/json/`);
  return response.data;
};

export const getRecorrido = async (recorridoId: number): Promise<Recorrido> => {
  const response = await api.get<Recorrido>(`/api/rutas/recorrido/${recorridoId}/json/`);
  return response.data;
};

export default {
  getEmpresas,
  getRutasEmpresa,
  getRutaCompleta,
  getRecorrido,
};
