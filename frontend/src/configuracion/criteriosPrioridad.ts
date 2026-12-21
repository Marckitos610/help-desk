// Criterios de referencia para explicar la prioridad antes de registrar una petición.
export const CRITERIOS_PRIORIDAD: Record<string, string> = {
  Crítica: 'Afecta la operación de la empresa o de un grupo completo.',
  Alta: 'Impide una actividad de negocio o administrativa importante.',
  Media: 'Afecta a una persona o actividad, con alternativa temporal.',
  Baja: 'Mejora o solicitud sin impacto en la operación.',
};

export const CRITERIO_PRIORIDAD_GENERICO =
  'El área revisará el impacto de la petición para determinar su atención.';

export function obtenerCriterioPrioridad(nombre: string): string {
  return CRITERIOS_PRIORIDAD[nombre] ?? CRITERIO_PRIORIDAD_GENERICO;
}
