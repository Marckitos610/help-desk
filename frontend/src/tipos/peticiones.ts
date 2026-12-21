// Tipos del dominio de peticiones, solicitudes al API y filtros de consulta.
import type { RespuestaPaginada } from '@/tipos/api';
import type { NombreRol } from '@/tipos/autenticacion';

export type EstadoPeticion =
  'ABIERTA' | 'EN_REVISION' | 'EN_PROCESO' | 'EN_ESPERA' | 'RESUELTA' | 'CERRADA';

// Pendiente de confirmar con backend: secuencia única global; el folio completo puede conservarse solo como dato interno.
export interface PersonaResumen {
  id?: number;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
}

export interface PeticionResumen {
  id: number;
  numero: number;
  folio: string;
  asunto: string;
  estado: EstadoPeticion;
  area: { id: number; nombre: string };
  tipoIncidencia: { id: number; nombre: string };
  prioridad: {
    id: number;
    nombre: string;
    colorHex: string;
    tiempoObjetivoMinutos: number;
  };
  solicitante: {
    id: number;
    nombres?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string | null;
    nombreCompleto: string;
  };
  responsable: {
    id: number;
    nombres?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string | null;
    nombreCompleto: string;
  } | null;
  fechaCreacion: string;
  fechaVencimiento: string;
  fechaActualizacion: string;
  permisosOperativos: PermisosOperativosPeticion;
}

export interface SolicitudCrearPeticion {
  areaId: number;
  tipoIncidenciaId: number;
  prioridadId: number;
  asunto: string;
  descripcion: string;
}

export interface FiltrosPeticionesApi {
  page?: number;
  size?: number;
  estado?: EstadoPeticion;
  areaId?: number;
  prioridadId?: number;
  search?: string;
}

export interface FiltrosBandeja {
  page: number;
  size: number;
  search?: string;
  areaId?: number;
  estado?: EstadoPeticion;
  tipoIncidenciaId?: number;
  prioridadId?: number;
  responsable?: 'TODOS' | 'SIN_ASIGNAR' | 'MIOS' | number;
  desde?: string;
  hasta?: string;
  soloVencidas?: boolean;
  soloAlertasVencimiento?: boolean;
  orden?: 'VENCIMIENTO_ASC' | 'CREACION_DESC' | 'PRIORIDAD_DESC';
}

export type FiltrosConteoEstadosBandeja = Omit<FiltrosBandeja, 'page' | 'size' | 'estado'>;

export type GrupoEstadoPeticion = 'TODAS' | 'EN_CURSO' | 'RESUELTAS' | 'CERRADAS';

export interface FiltrosMisPeticiones {
  page: number;
  size: number;
  search?: string;
  estado?: EstadoPeticion;
  grupoEstado?: GrupoEstadoPeticion;
  areaId?: number;
  prioridadId?: number;
  desde?: string;
  hasta?: string;
  soloVencidas?: boolean;
  soloPorEvaluar?: boolean;
}

export interface AdjuntoMeta {
  id: number;
  nombre: string;
  tamanoBytes: number;
  tipoMime: string;
  fechaCarga: string;
  autor: { nombreCompleto: string };
}

export interface EvaluacionPeticion {
  calificacion: number;
  comentario: string | null;
  fecha: string;
}

export interface PermisosPeticion {
  puedeComentar: boolean;
  puedeConfirmar: boolean;
  puedeReabrir: boolean;
  puedeEvaluar: boolean;
}

export interface PermisosOperativosPeticion {
  puedeAsignar: boolean;
  puedeReasignar: boolean;
  puedeReenviar: boolean;
  transicionesPermitidas: EstadoPeticion[];
}

export interface PeticionDetalle extends PeticionResumen {
  descripcion: string;
  adjuntos: AdjuntoMeta[];
  evaluacion: EvaluacionPeticion | null;
  fechaResolucion: string | null;
  fechaCierre: string | null;
  permisos: PermisosPeticion;
}

export interface ComentarioPeticion {
  id: number;
  texto: string;
  autor: {
    id: number;
    nombres?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string | null;
    nombreCompleto: string;
    rol: NombreRol;
  };
  fecha: string;
  adjuntos: AdjuntoMeta[];
}

export type TipoMovimientoBitacora =
  | 'CREACION'
  | 'CAMBIO_ESTADO'
  | 'ASIGNACION'
  | 'REASIGNACION'
  | 'REENVIO_AREA'
  | 'CAMBIO_PRIORIDAD'
  | 'COMENTARIO'
  | 'ADJUNTO'
  | 'REAPERTURA'
  | 'CONFIRMACION'
  | 'EVALUACION'
  | 'CIERRE_AUTOMATICO';

export interface MovimientoBitacora {
  id: number;
  fecha: string;
  usuario: {
    id?: number;
    nombres?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string | null;
    nombreCompleto: string;
  };
  tipo: TipoMovimientoBitacora;
  detalle: string;
}

export interface SolicitudCrearComentario {
  folio: string;
  texto: string;
  archivos: File[];
  claveIdempotencia: string;
  alProgresar?: (porcentaje: number) => void;
}

export interface SolicitudReabrirPeticion {
  folio: string;
  motivo: string;
}

export interface SolicitudEvaluarPeticion {
  folio: string;
  calificacion: number;
  comentario?: string;
}

export interface ResponsablePeticion {
  id: number;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  cargaActiva: number;
}

export interface SolicitudAsignarPeticion {
  folio: string;
  responsableId: number;
}

export interface SolicitudReasignarPeticion extends SolicitudAsignarPeticion {
  motivo: string;
}

export interface SolicitudReenviarPeticion {
  folio: string;
  areaId: number;
  areaActualId: number;
  tipoIncidenciaId: number;
  motivo: string;
}

export interface SolicitudCambiarEstadoPeticion {
  folio: string;
  estado: EstadoPeticion;
  notaResolucion?: string;
  motivo?: string;
}

export interface SolicitudOperacionPeticion {
  solicitud:
    | SolicitudAsignarPeticion
    | SolicitudReasignarPeticion
    | SolicitudReenviarPeticion
    | SolicitudCambiarEstadoPeticion;
  claveIdempotencia: string;
}

export type ConteoEstadosBandeja = Partial<Record<EstadoPeticion, number>>;

export interface ResumenAlertasVencimiento {
  vencidas: number;
  porVencer: number;
}

export type RespuestaPeticiones = RespuestaPaginada<PeticionResumen>;
export type RespuestaMisPeticiones = RespuestaPaginada<PeticionResumen>;
