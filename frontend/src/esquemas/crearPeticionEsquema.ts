// Validación del formulario de registro de peticiones y sus límites visibles.
import { z } from 'zod';
import { MAX_ADJUNTOS } from '@/configuracion/adjuntos';

const archivoEsquema = z.custom<File>(
  (valor) => typeof File !== 'undefined' && valor instanceof File,
  'Selecciona un archivo válido.',
);

export const crearPeticionFormularioEsquema = z.object({
  areaId: z.number().int().positive('Selecciona un área.'),
  tipoIncidenciaId: z.number().int().positive('Selecciona un tipo de incidencia.'),
  prioridadId: z.number().int().positive('Selecciona una prioridad.'),
  asunto: z
    .string()
    .trim()
    .min(5, 'Escribe al menos 5 caracteres.')
    .max(120, 'Máximo 120 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .min(20, 'Escribe al menos 20 caracteres.')
    .max(2000, 'Máximo 2000 caracteres.'),
  archivos: z.array(archivoEsquema).max(MAX_ADJUNTOS, 'Puedes adjuntar hasta 3 archivos.'),
});
