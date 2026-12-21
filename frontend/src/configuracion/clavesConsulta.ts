// Claves centralizadas para mantener coherentes las consultas e invalidaciones de caché.
import type { FiltrosTiposIncidenciaAdmin } from '@/tipos/catalogos';
import type { FiltrosNotificaciones } from '@/tipos/notificaciones';
import type { FiltrosUsuariosApi } from '@/tipos/usuarios';
import type {
  FiltrosBandeja,
  FiltrosConteoEstadosBandeja,
  FiltrosMisPeticiones,
} from '@/tipos/peticiones';
import type { AgrupacionReporte, FiltrosReportes } from '@/tipos/reportes';
import type { FiltrosActividad } from '@/tipos/sistema';

export const claves = {
  admin: {
    actividad: (filtros: FiltrosActividad) => ['admin', 'actividad', filtros] as const,
    configuracion: (areaId?: number | null) => ['admin', 'configuracion', areaId ?? null] as const,
    areas: () => ['admin', 'areas'] as const,
    prioridades: () => ['admin', 'prioridades'] as const,
    roles: () => ['admin', 'roles'] as const,
    tiposIncidencia: (filtros?: FiltrosTiposIncidenciaAdmin) =>
      filtros === undefined
        ? (['admin', 'tipos-incidencia'] as const)
        : (['admin', 'tipos-incidencia', filtros] as const),
    usuarios: (filtros?: FiltrosUsuariosApi) =>
      filtros === undefined
        ? (['admin', 'usuarios'] as const)
        : (['admin', 'usuarios', filtros] as const),
    usuariosConteoRoles: () => ['admin', 'usuarios', 'conteo-roles'] as const,
  },
  catalogos: {
    areas: () => ['catalogos', 'areas'] as const,
    prioridades: () => ['catalogos', 'prioridades'] as const,
    tiposIncidenciaPorArea: (areaId: number) => ['catalogos', 'tipos-incidencia', areaId] as const,
    tiposIncidencia: () => ['catalogos', 'tipos-incidencia'] as const,
  },
  areas: {
    personal: (areaId: number) => ['areas', 'personal', areaId] as const,
  },
  peticiones: {
    alertasVencimiento: () => ['peticiones', 'alertas-vencimiento'] as const,
    todas: () => ['peticiones'] as const,
    mias: (filtros: FiltrosMisPeticiones) => ['peticiones', 'mias', filtros] as const,
    bandeja: (filtros?: FiltrosBandeja) =>
      filtros === undefined
        ? (['peticiones', 'bandeja'] as const)
        : (['peticiones', 'bandeja', filtros] as const),
    conteoEstados: (filtros?: FiltrosConteoEstadosBandeja) =>
      filtros === undefined
        ? (['peticiones', 'conteo-estados-bandeja'] as const)
        : (['peticiones', 'conteo-estados-bandeja', filtros] as const),
    responsables: (areaId: number) => ['peticiones', 'responsables', areaId] as const,
    detalle: (folio: string) => ['peticiones', 'detalle', folio] as const,
    comentarios: (folio: string) => ['peticiones', 'comentarios', folio] as const,
    bitacora: (folio: string) => ['peticiones', 'bitacora', folio] as const,
    adjunto: (folio: string, id: number) => ['peticiones', 'adjunto', folio, id] as const,
    confirmar: (folio: string) => ['peticiones', 'confirmar', folio] as const,
    reabrir: (folio: string) => ['peticiones', 'reabrir', folio] as const,
    evaluacion: (folio: string) => ['peticiones', 'evaluacion', folio] as const,
  },
  notificaciones: {
    lista: (filtros?: FiltrosNotificaciones) =>
      filtros === undefined
        ? (['notificaciones', 'lista'] as const)
        : (['notificaciones', 'lista', filtros] as const),
    conteo: () => ['notificaciones', 'conteo'] as const,
  },
  tablero: {
    resumen: () => ['tablero', 'resumen'] as const,
  },
  reportes: {
    resumen: (filtros: FiltrosReportes) => ['reportes', 'resumen', filtros] as const,
    serie: (filtros: FiltrosReportes, agrupacion: AgrupacionReporte) =>
      ['reportes', 'serie', filtros, agrupacion] as const,
    frecuentes: (filtros: FiltrosReportes) => ['reportes', 'frecuentes', filtros] as const,
    cargaResponsables: (filtros: FiltrosReportes) =>
      ['reportes', 'carga-responsables', filtros] as const,
    satisfaccion: (filtros: FiltrosReportes) => ['reportes', 'satisfaccion', filtros] as const,
  },
};
