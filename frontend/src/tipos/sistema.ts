// Tipos de configuración general y registro de actividad administrativa.
import type { RespuestaPaginada } from '@/tipos/api';
import type { UsuarioAdmin } from '@/tipos/usuarios';

export type AccionActividad =
  | 'INICIO_SESION'
  | 'CIERRE_SESION'
  | 'INTENTO_FALLIDO'
  | 'CAMBIO_CONTRASENA'
  | 'USUARIO_CREADO'
  | 'USUARIO_EDITADO'
  | 'CAMBIO_ROL'
  | 'USUARIO_DESACTIVADO'
  | 'USUARIO_ACTIVADO'
  | 'CATALOGO_CREADO'
  | 'CATALOGO_EDITADO'
  | 'CATALOGO_DESACTIVADO'
  | 'CONFIGURACION_EDITADA'
  | 'DIA_INHABIL_AGREGADO'
  | 'DIA_INHABIL_ELIMINADO'
  | 'REPORTE_EXPORTADO'
  | 'IMPORTACION_USUARIOS';

export interface RegistroActividad {
  id: number;
  fecha: string;
  usuario: Pick<
    UsuarioAdmin,
    'id' | 'nombres' | 'apellidoPaterno' | 'apellidoMaterno' | 'nombreCompleto'
  >;
  accion: AccionActividad;
  detalle: string;
  ip: string | null;
  entidad?: string;
  entidadId?: string | number;
}

export interface FiltrosActividad {
  desde?: string;
  hasta?: string;
  usuarioId?: number;
  accion?: AccionActividad;
  pagina: number;
  tamano: number;
}

export type RespuestaActividad = RespuestaPaginada<RegistroActividad>;

export interface DiaInhabil {
  fecha: string;
  descripcion: string;
}

export interface ConfiguracionGeneral {
  plazoConfirmacionDias: number;
  diasInhabiles: DiaInhabil[];
  horaInicio: string;
  horaFin: string;
  diasLaborables: number[];
  umbralProximaAVencerPorcentaje: number;
  areaId?: number | null;
  origen?: 'GENERAL' | 'AREA';
  usaConfiguracionPropia?: boolean;
  tiemposObjetivoPorPrioridad?: Record<number, number>;
}
