// Resultados seguros y agrupados para el buscador global autenticado.
import type { EstadoPeticion } from '@/tipos/peticiones';
import type { Rol, AreaResumen } from '@/tipos/autenticacion';

export interface ResultadoPeticionBusqueda {
  folio: string;
  asunto: string;
  estado: EstadoPeticion;
  areaId: number;
  areaNombre: string;
}

export interface ResultadoAreaBusqueda {
  id: number;
  nombre: string;
  peticionesAbiertas: number;
}

export interface ResultadoPersonaBusqueda {
  id: number;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  rol: Rol;
  area?: AreaResumen | null;
  foto?: string | null;
}

export interface ResultadosBusqueda {
  peticiones: ResultadoPeticionBusqueda[];
  areas: ResultadoAreaBusqueda[];
  personas: ResultadoPersonaBusqueda[];
}
