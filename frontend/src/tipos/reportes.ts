export type AgrupacionReporte = 'DIA' | 'SEMANA' | 'MES';
export type FormatoReporte = 'CSV' | 'XLSX';
export type SeccionReporte = 'RESUMEN' | 'DETALLE' | 'CARGA' | 'SATISFACCION';

export interface FiltrosReportes {
  desde: string;
  hasta: string;
  areaId?: number;
  tipoIncidenciaId?: number;
  responsableId?: number;
  prioridadId?: number;
}

export interface ResumenReporte {
  recibidas: number;
  atendidas: number;
  pendientes: number;
  vencidas: number;
  tiempoPrimeraRespuestaPromedioHoras: number;
  tiempoResolucionPromedioHoras: number;
  cumplimientoPorcentaje: number;
  satisfaccionPromedio: number;
  totalEvaluaciones: number;
}

export interface PuntoSerieReporte {
  periodo: string;
  recibidas: number;
  atendidas: number;
  vencidas: number;
}

export interface FrecuentesReporte {
  porArea: { nombre: string; total: number }[];
  porTipo: { nombre: string; areaNombre: string; total: number }[];
}

export interface CargaResponsableReporte {
  responsableNombre: string;
  areaNombre: string;
  asignadas: number;
  enProceso: number;
  resueltas: number;
  vencidas: number;
  tiempoResolucionPromedioHoras: number;
}

export interface ComentarioRecienteReporte {
  folio: string;
  calificacion: number;
  comentario: string;
  fecha: string;
}

export interface SatisfaccionReporte {
  distribucion: Record<'1' | '2' | '3' | '4' | '5', number>;
  promedio: number;
  comentariosRecientes: ComentarioRecienteReporte[];
}

export interface ResultadoExportacionReporte {
  blob: Blob;
  nombreArchivo: string;
  aviso?: string;
}
