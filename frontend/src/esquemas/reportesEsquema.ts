import { z } from 'zod';

const conteo = z.number().int().nonnegative();

export const filtrosReportesApiEsquema = z.object({
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  areaId: z.number().int().positive().optional(),
  tipoIncidenciaId: z.number().int().positive().optional(),
  responsableId: z.number().int().positive().optional(),
  prioridadId: z.number().int().positive().optional(),
});

export const resumenReporteApiEsquema = z.object({
  recibidas: conteo,
  atendidas: conteo,
  pendientes: conteo,
  vencidas: conteo,
  tiempoPrimeraRespuestaPromedioHoras: z.number().nonnegative(),
  tiempoResolucionPromedioHoras: z.number().nonnegative(),
  cumplimientoPorcentaje: z.number().min(0).max(100),
  satisfaccionPromedio: z.number().min(0).max(5),
  totalEvaluaciones: conteo,
});

export const serieReporteApiEsquema = z.array(
  z.object({
    periodo: z.string().min(1),
    recibidas: conteo,
    atendidas: conteo,
    vencidas: conteo,
  }),
);

export const frecuentesReporteApiEsquema = z.object({
  porArea: z
    .array(
      z.object({
        nombre: z.string().min(1),
        total: conteo,
      }),
    )
    .max(10),
  porTipo: z
    .array(
      z.object({
        nombre: z.string().min(1),
        areaNombre: z.string().min(1),
        total: conteo,
      }),
    )
    .max(10),
});

export const cargaResponsablesReporteApiEsquema = z.array(
  z.object({
    responsableNombre: z.string().min(1),
    areaNombre: z.string().min(1),
    asignadas: conteo,
    enProceso: conteo,
    resueltas: conteo,
    vencidas: conteo,
    tiempoResolucionPromedioHoras: z.number().nonnegative(),
  }),
);

export const satisfaccionReporteApiEsquema = z.object({
  distribucion: z.object({
    '1': conteo,
    '2': conteo,
    '3': conteo,
    '4': conteo,
    '5': conteo,
  }),
  promedio: z.number().min(0).max(5),
  comentariosRecientes: z.array(
    z.object({
      folio: z.string().min(1),
      calificacion: z.number().int().min(1).max(5),
      comentario: z.string(),
      fecha: z.string().min(1),
    }),
  ),
});
