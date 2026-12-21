// Adaptación de errores de campo del backend a los errores de react-hook-form.
import type { FieldValues, UseFormSetError, FieldPath } from 'react-hook-form';

export function aplicarErroresServidor<T extends FieldValues>(
  erroresCampo: Record<string, string>,
  setError: UseFormSetError<T>,
): void {
  for (const [campo, mensaje] of Object.entries(erroresCampo)) {
    setError(campo as FieldPath<T>, {
      type: 'server',
      message: mensaje,
    });
  }
}
