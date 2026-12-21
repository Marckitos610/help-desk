// Validaciones de formularios y respuestas API para el catálogo de prioridades.
import { z } from 'zod';

export const prioridadEsquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, 'Escribe al menos 3 caracteres.')
    .max(40, 'Máximo 40 caracteres.'),
  tiempoObjetivoMinutos: z
    .number()
    .int('Ingresa un número entero de minutos.')
    .min(15, 'El mínimo es 15 minutos.')
    .max(43200, 'El máximo es 43200 minutos.'),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Usa un color hexadecimal, por ejemplo #EA580C'),
  activo: z.boolean(),
});

export const prioridadAdminApiEsquema = z.object({
  id: z.number().int().positive(),
  nombre: z.string(),
  nivelOrden: z.number().int(),
  tiempoObjetivoMinutos: z.number().int(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  activo: z.boolean(),
});

export const listaPrioridadesAdminApiEsquema = z.array(prioridadAdminApiEsquema);

export const prioridadCatalogoApiEsquema = z.object({
  id: z.number().int().positive(),
  nombre: z.string().min(1),
  tiempoObjetivoMinutos: z.number().int().positive(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export const listaPrioridadesCatalogoApiEsquema = z.array(prioridadCatalogoApiEsquema);
