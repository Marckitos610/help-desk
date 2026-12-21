// Validación de áreas resumidas devueltas por el catálogo disponible para formularios.
import { z } from 'zod';

export const areaCatalogoApiEsquema = z.object({
  id: z.number().int().positive(),
  nombre: z.string().min(1),
});

export const listaAreasCatalogoApiEsquema = z.array(areaCatalogoApiEsquema);
