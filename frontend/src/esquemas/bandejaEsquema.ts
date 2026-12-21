// Validación de filtros y solicitudes operativas de la bandeja del área.
import { z } from 'zod';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import type { EstadoPeticion } from '@/tipos/peticiones';

const estados = Object.keys(ESTADOS_PETICION) as [EstadoPeticion, ...EstadoPeticion[]];

export const filtrosBandejaEsquema = z
  .object({
    page: z.number().int().nonnegative(),
    size: z.number().int().positive(),
    search: z.string().trim().max(120).optional(),
    areaId: z.number().int().positive().optional(),
    estado: z.enum(estados).optional(),
    tipoIncidenciaId: z.number().int().positive().optional(),
    prioridadId: z.number().int().positive().optional(),
    responsable: z
      .union([
        z.literal('TODOS'),
        z.literal('SIN_ASIGNAR'),
        z.literal('MIOS'),
        z.number().int().positive(),
      ])
      .optional(),
    desde: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    hasta: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    soloVencidas: z.boolean().optional(),
    soloAlertasVencimiento: z.boolean().optional(),
    orden: z.enum(['VENCIMIENTO_ASC', 'CREACION_DESC', 'PRIORIDAD_DESC']).optional(),
  })
  .superRefine((filtros, contexto) => {
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      contexto.addIssue({
        code: 'custom',
        path: ['hasta'],
        message: 'La fecha final debe ser posterior a la inicial.',
      });
    }
  });

export const solicitudAsignarEsquema = z.object({
  responsableId: z.number().int().positive(),
});

export const solicitudReasignarEsquema = z.object({
  responsableId: z.number().int().positive(),
  motivo: z.string().trim().min(10).max(255),
});

export const solicitudReenviarEsquema = z
  .object({
    areaId: z.number().int().positive(),
    areaActualId: z.number().int().positive(),
    tipoIncidenciaId: z.number().int().positive(),
    motivo: z.string().trim().min(10).max(255),
  })
  .refine((datos) => datos.areaId !== datos.areaActualId, {
    path: ['areaId'],
    message: 'Selecciona un área distinta a la actual.',
  });

export const solicitudCambiarEstadoEsquema = z
  .object({
    estado: z.enum(estados),
    notaResolucion: z.string().trim().min(20).max(1000).optional(),
    motivo: z.string().trim().min(10).max(255).optional(),
  })
  .superRefine((datos, contexto) => {
    if (datos.estado === 'RESUELTA' && !datos.notaResolucion) {
      contexto.addIssue({
        code: 'custom',
        path: ['notaResolucion'],
        message: 'La nota de resolución debe tener entre 20 y 1000 caracteres.',
      });
    }
    if (datos.estado === 'EN_ESPERA' && !datos.motivo) {
      contexto.addIssue({
        code: 'custom',
        path: ['motivo'],
        message: 'El motivo debe tener entre 10 y 255 caracteres.',
      });
    }
  });
