// Comprueba los resultados agrupados que entrega el buscador global.
import { z } from 'zod';
import { NOMBRES_ROL } from '@/utilidades/roles';

const nombreRol = z.enum(NOMBRES_ROL);

export const resultadosBusquedaEsquema = z.object({
  peticiones: z
    .array(
      z.object({
        folio: z.string(),
        asunto: z.string(),
        estado: z.enum([
          'ABIERTA',
          'EN_REVISION',
          'EN_PROCESO',
          'EN_ESPERA',
          'RESUELTA',
          'CERRADA',
        ]),
        areaId: z.number().int().positive(),
        areaNombre: z.string(),
      }),
    )
    .max(5),
  areas: z
    .array(
      z.object({
        id: z.number().int().positive(),
        nombre: z.string(),
        peticionesAbiertas: z.number().int().nonnegative(),
      }),
    )
    .max(5),
  personas: z
    .array(
      z.object({
        id: z.number().int().positive(),
        nombres: z.string(),
        apellidoPaterno: z.string(),
        apellidoMaterno: z.string().nullable(),
        nombreCompleto: z.string(),
        rol: z.object({
          id: z.number(),
          nombre: nombreRol,
          esAreaOperativa: z.boolean(),
          alcanceGlobal: z.boolean(),
        }),
        area: z.object({ id: z.number(), nombre: z.string() }).nullable(),
        foto: z.string().nullable(),
      }),
    )
    .max(5),
});
