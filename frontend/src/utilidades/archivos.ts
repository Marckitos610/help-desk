// Validaciones ligeras y formato legible para los archivos adjuntos del usuario.
import { MAX_TAMANO_BYTES, TIPOS_ADJUNTO_PERMITIDOS } from '@/configuracion/adjuntos';

export function formatearTamano(tamanoBytes: number): string {
  if (tamanoBytes < 1024) {
    return `${tamanoBytes} B`;
  }
  if (tamanoBytes < 1024 * 1024) {
    return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(
      tamanoBytes / 1024,
    )} KB`;
  }
  return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(
    tamanoBytes / (1024 * 1024),
  )} MB`;
}

export function obtenerMotivoRechazoArchivo(
  archivo: Pick<File, 'name' | 'size' | 'type'>,
): string | null {
  if (archivo.size > MAX_TAMANO_BYTES) {
    return 'El archivo supera el límite de 5 MB.';
  }

  const extension = archivo.name.slice(archivo.name.lastIndexOf('.')).toLowerCase();
  const tipoValido = TIPOS_ADJUNTO_PERMITIDOS.some(
    (tipo) =>
      tipo.mime === archivo.type.toLowerCase() &&
      tipo.extensiones.some((extensionPermitida) => extension === extensionPermitida),
  );
  return tipoValido ? null : 'El tipo o la extensión del archivo no están permitidos.';
}
