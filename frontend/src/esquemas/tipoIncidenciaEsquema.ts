// Validaciones del formulario y de las respuestas API para tipos de incidencia.
import { z } from 'zod';

export const tipoIncidenciaEsquema = z.object({
  areaId: z.number().int().positive(),
  nombre: z
    .string()
    .trim()
    .min(3, 'Escribe al menos 3 caracteres.')
    .max(100, 'Máximo 100 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .min(10, 'Escribe al menos 10 caracteres.')
    .max(255, 'Máximo 255 caracteres.'),
});

export const tipoIncidenciaAdminApiEsquema = z
  .object({
    id: z.number().int().positive(),
    areaId: z.number().int().positive(),
    nombre: z.string(),
    descripcion: z.string().nullable().optional(),
    activo: z.boolean(),
  })
  .transform((tipo) => ({
    ...tipo,
    descripcion: tipo.descripcion ?? '',
  }));

export const listaTiposIncidenciaAdminApiEsquema = z.array(tipoIncidenciaAdminApiEsquema);

export const respuestaPaginadaTiposIncidenciaAdminApiEsquema = z.object({
  content: z.array(tipoIncidenciaAdminApiEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});

export const tipoIncidenciaCatalogoApiEsquema = z
  .object({
    id: z.number().int().positive(),
    areaId: z.number().int().positive(),
    nombre: z.string().min(1),
    descripcion: z.string().nullable().optional(),
  })
  .transform((tipo) => ({
    ...tipo,
    descripcion: tipo.descripcion ?? '',
  }));

export const listaTiposIncidenciaCatalogoApiEsquema = z.array(tipoIncidenciaCatalogoApiEsquema);
