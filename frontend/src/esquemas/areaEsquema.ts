// Validaciones de formularios y respuestas API para el catálogo administrativo de áreas.
import { z } from 'zod';

export const areaEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, 'Escribe al menos 3 caracteres.')
    .max(80, 'Máximo 80 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .min(10, 'Escribe al menos 10 caracteres.')
    .max(255, 'Máximo 255 caracteres.'),
});

export const areaAdminApiEsquema = z
  .object({
    id: z.number().int().positive(),
    nombre: z.string(),
    descripcion: z.string().nullable().optional(),
    activo: z.boolean(),
  })
  .transform((area) => ({
    ...area,
    descripcion: area.descripcion ?? '',
  }));

export const listaAreasAdminApiEsquema = z.array(areaAdminApiEsquema);
