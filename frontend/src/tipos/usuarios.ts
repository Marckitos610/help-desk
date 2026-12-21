// Tipos de usuarios administrativos, filtros y solicitudes literales para la API v1.
import type { AreaResumen, Rol } from '@/tipos/autenticacion';

// Pendiente de confirmar con backend: enviar los tres campos por separado.
export interface UsuarioAdmin {
  id: number;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  correo: string;
  rol: Rol;
  area: AreaResumen | null;
  activo: boolean;
}

export interface FiltrosUsuariosApi {
  page: number;
  size: number;
  search?: string;
  rolId?: number;
  areaId?: number;
  activo?: boolean;
}

export interface SolicitudCrearUsuarioApi {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  correo: string;
  password: string;
  rolId: number;
  areaId: number | null;
}

export interface SolicitudActualizarUsuarioApi {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  correo: string;
  rolId: number;
  areaId: number | null;
}

// Pendiente de confirmar con backend: el alta masiva omite contraseña y activa el flujo temporal.
export interface UsuarioImportacionApi {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  correo: string;
  rolId: number;
  areaId: number | null;
}

export interface RespuestaImportacionUsuariosApi {
  creados: number;
  errores: Array<{ fila: number; motivo: string }>;
}
