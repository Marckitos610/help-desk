import { z } from 'zod';

export const tipoNotificacionEsquema = z.enum([
  'PETICION_REGISTRADA',
  'CAMBIO_ESTADO',
  'NUEVO_COMENTARIO',
  'ASIGNACION',
  'REENVIO_AREA',
  'PETICION_RESUELTA',
  'PROXIMA_A_VENCER',
  'VENCIDA',
]);

export const notificacionApiEsquema = z
  .object({
    id: z.number().int().positive(),
    tipo: tipoNotificacionEsquema,
    titulo: z.string(),
    mensaje: z.string(),
    folio: z.string().nullable(),
    fecha: z.string().datetime({ offset: true }),
    leida: z.boolean(),
  })
  .superRefine((notificacion, contexto) => {
    if (!Object.prototype.hasOwnProperty.call(notificacion, 'folio')) {
      contexto.addIssue({
        code: 'custom',
        message: 'El campo folio debe estar presente.',
        path: ['folio'],
      });
    }
  })
  .transform((notificacion) => ({
    ...notificacion,
    folio: notificacion.folio ?? null,
  }));

export const respuestaNotificacionesApiEsquema = z.object({
  content: z.array(notificacionApiEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});

export const conteoNotificacionesApiEsquema = z.object({
  total: z.number().int().nonnegative(),
});
