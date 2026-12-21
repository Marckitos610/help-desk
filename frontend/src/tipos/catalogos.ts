// Tipos de los catálogos administrativos y sus solicitudes literales a la API.
import type { AreaResumen, Rol } from '@/tipos/autenticacion';
import type { RespuestaPaginada } from '@/tipos/api';

export interface AreaAdmin {
  id: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
}

export interface PrioridadAdmin {
  id: number;
  nombre: string;
  nivelOrden: number;
  tiempoObjetivoMinutos: number;
  colorHex: string;
  activo: boolean;
}

export interface SolicitudAreaApi {
  nombre: string;
  descripcion: string;
}

export interface SolicitudPrioridadApi {
  nombre: string;
  tiempoObjetivoMinutos: number;
  colorHex: string;
  activo: boolean;
}

export interface SolicitudEstadoApi {
  activo: boolean;
}

export interface RolAdmin extends Rol {
  descripcion: string;
  areaId?: number | null;
}

export interface TipoIncidenciaAdmin {
  id: number;
  areaId: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
}

export interface FiltrosTiposIncidenciaAdmin {
  page: number;
  size: number;
  search?: string;
  areaId?: number;
  activo?: boolean;
}

export type RespuestaTiposIncidenciaAdmin = RespuestaPaginada<TipoIncidenciaAdmin>;

export interface TipoIncidenciaCatalogo {
  id: number;
  areaId: number;
  nombre: string;
  descripcion: string;
}

export interface SolicitudTipoIncidenciaApi {
  areaId: number;
  nombre: string;
  descripcion: string;
}

export type AreaCatalogo = AreaResumen;

export interface PrioridadCatalogo {
  id: number;
  nombre: string;
  colorHex: string;
  tiempoObjetivoMinutos: number;
}
