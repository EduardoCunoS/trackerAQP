// mobile/src/api/rutas.ts
import api from './axios';
import { Coordenada, ResultadoBusqueda, RutaCombinada } from '../types';

export const buscarRutasBackend = async (puntoA: Coordenada, puntoB: Coordenada): Promise<ResultadoBusqueda> => {
  const response = await api.post<ResultadoBusqueda>('/api/rutas/buscar-rutas/', {
    punto_a: puntoA,
    punto_b: puntoB,
  });
  return response.data;
};

export const buscarRutasCombinadasBackend = async (puntoA: Coordenada, puntoB: Coordenada): Promise<RutaCombinada[]> => {
  const response = await api.post<RutaCombinada[]>('/api/rutas/buscar-rutas-combinadas/', {
    punto_a: puntoA,
    punto_b: puntoB,
  });
  return response.data;
};

export default {
  buscarRutasBackend,
  buscarRutasCombinadasBackend,
};
