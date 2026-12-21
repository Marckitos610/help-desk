// Validación Zod del resumen opcional del tablero según el contrato de API.
import { z } from 'zod';
import { peticionResumenApiEsquema } from '@/esquemas/peticionEsquema';
import type { ResumenTablero } from '@/tipos/tablero';

const conteoEsquema = z.number().int().nonnegative();

const resumenTableroEsquema = z.object({
  solicitante: z
    .object({
      enCurso: conteoEsquema,
      porConfirmar: conteoEsquema,
      porEvaluar: conteoEsquema,
      resueltasMes: conteoEsquema,
      recientes: z.array(peticionResumenApiEsquema).max(5),
    })
    .optional(),
  area: z
    .object({
      areaNombre: z.string().min(1),
      porEstado: z.object({
        ABIERTA: conteoEsquema.optional(),
        EN_REVISION: conteoEsquema.optional(),
        EN_PROCESO: conteoEsquema.optional(),
        EN_ESPERA: conteoEsquema.optional(),
        RESUELTA: conteoEsquema.optional(),
        CERRADA: conteoEsquema.optional(),
      }),
      sinAsignar: conteoEsquema,
      asignadasAMi: conteoEsquema,
      proximasAVencer: conteoEsquema,
      vencidas: conteoEsquema,
      resueltasHoy: conteoEsquema,
      urgentes: z.array(peticionResumenApiEsquema).max(5),
    })
    .optional(),
  global: z
    .object({
      totalAbiertas: conteoEsquema,
      vencidas: conteoEsquema,
      cumplimientoMes: z.number().min(0).max(100),
      tiempoPromedioResolucionHoras: z.number().nonnegative(),
      satisfaccionPromedio: z.number().min(0).max(5),
      porArea: z.array(
        z.object({
          areaId: z.number().int().positive(),
          areaNombre: z.string().min(1),
          abiertas: conteoEsquema,
          vencidas: conteoEsquema,
        }),
      ),
      tendencia: z.array(
        z.object({
          fecha: z.string().min(10),
          recibidas: conteoEsquema,
          resueltas: conteoEsquema,
        }),
      ),
    })
    .optional(),
});

export const resumenTableroApiEsquema = resumenTableroEsquema.transform(
  (resumen): ResumenTablero => resumen,
);
