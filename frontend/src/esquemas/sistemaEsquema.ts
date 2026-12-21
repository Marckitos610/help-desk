// Esquemas Zod para los contratos de administración del sistema.
import { z } from 'zod';

export const diaInhabilEsquema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descripcion: z.string().trim().min(1).max(120),
});

export const parametrosConfiguracionEsquema = z
  .object({
    plazoConfirmacionDias: z.number().int().min(1).max(30),
    horaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    horaFin: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    diasLaborables: z.array(z.number().int().min(0).max(6)).min(1),
    umbralProximaAVencerPorcentaje: z.number().int().min(5).max(90),
  })
  .refine((datos) => datos.horaInicio < datos.horaFin, {
    path: ['horaFin'],
    message: 'La hora de fin debe ser posterior al inicio.',
  });

export const tiemposObjetivoPorPrioridadEsquema = z.record(
  z.string(),
  z.number().int().min(1).max(100000),
);

export const configuracionGeneralEsquema = parametrosConfiguracionEsquema.extend({
  diasInhabiles: z.array(diaInhabilEsquema),
});

export const registroActividadEsquema = z.object({
  id: z.number().int().positive(),
  fecha: z.string().datetime({ offset: true }),
  usuario: z.object({
    id: z.number().int().positive(),
    nombres: z.string(),
    apellidoPaterno: z.string(),
    apellidoMaterno: z.string().nullable().optional(),
    nombreCompleto: z.string(),
  }),
  accion: z.enum([
    'INICIO_SESION',
    'CIERRE_SESION',
    'INTENTO_FALLIDO',
    'CAMBIO_CONTRASENA',
    'USUARIO_CREADO',
    'USUARIO_EDITADO',
    'CAMBIO_ROL',
    'USUARIO_DESACTIVADO',
    'USUARIO_ACTIVADO',
    'CATALOGO_CREADO',
    'CATALOGO_EDITADO',
    'CATALOGO_DESACTIVADO',
    'CONFIGURACION_EDITADA',
    'DIA_INHABIL_AGREGADO',
    'DIA_INHABIL_ELIMINADO',
    'REPORTE_EXPORTADO',
    'IMPORTACION_USUARIOS',
  ]),
  detalle: z.string(),
  ip: z.string().nullable(),
  entidad: z.string().optional(),
  entidadId: z.union([z.string(), z.number()]).optional(),
});

export const respuestaActividadEsquema = z.object({
  content: z.array(registroActividadEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});
