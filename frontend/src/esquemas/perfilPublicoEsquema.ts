// Valida la respuesta pública sin correo ni campos de seguridad.
import { z } from 'zod';
import { NOMBRES_ROL } from '@/utilidades/roles';

export const perfilPublicoEsquema = z.object({
  estado: z.enum(['ACTIVO', 'INACTIVO', 'NO_ENCONTRADO']),
  id: z.number().int().nonnegative(),
  nombres: z.string().optional(),
  apellidoPaterno: z.string().optional(),
  apellidoMaterno: z.string().nullable().optional(),
  nombreCompleto: z.string().optional(),
  nombreCorto: z.string().optional(),
  rol: z
    .object({
      id: z.number(),
      nombre: z.enum(NOMBRES_ROL),
      esAreaOperativa: z.boolean(),
      alcanceGlobal: z.boolean(),
    })
    .optional(),
  area: z.object({ id: z.number(), nombre: z.string() }).nullable().optional(),
  descripcion: z.string().max(160).nullable().optional(),
  foto: z.string().nullable().optional(),
  portada: z.string().optional(),
  fotoDisponible: z.boolean().optional(),
  portadaComoArchivo: z.boolean().optional(),
  peticionesAtendidasEsteMes: z.number().int().nonnegative().optional(),
});
