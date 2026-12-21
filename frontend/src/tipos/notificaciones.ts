import type { RespuestaPaginada } from '@/tipos/api';

// Pendiente de confirmar con backend: estas son las formas y los tipos literales de notificación v1.
// Las alertas de vencimiento las genera el backend; la interfaz solo las presenta.
export type TipoNotificacion =
  | 'PETICION_REGISTRADA'
  | 'CAMBIO_ESTADO'
  | 'NUEVO_COMENTARIO'
  | 'ASIGNACION'
  | 'REENVIO_AREA'
  | 'PETICION_RESUELTA'
  | 'PROXIMA_A_VENCER'
  | 'VENCIDA';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  folio: string | null;
  fecha: string;
  leida: boolean;
}

export interface FiltrosNotificaciones {
  page: number;
  size: number;
  soloNoLeidas?: boolean;
  tipo?: TipoNotificacion;
}

export type RespuestaNotificaciones = RespuestaPaginada<Notificacion>;
