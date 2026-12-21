// Límites de archivos adjuntos aceptados por los formularios de peticiones y comentarios.
export const MAX_ADJUNTOS = 3;
export const MAX_TAMANO_BYTES = 5 * 1024 * 1024;

// El backend debe validar tipo real y tamaño; esta validación es solo de experiencia de usuario.
export const TIPOS_ADJUNTO_PERMITIDOS = [
  { mime: 'image/jpeg', extensiones: ['.jpg', '.jpeg'] },
  { mime: 'image/png', extensiones: ['.png'] },
  { mime: 'image/webp', extensiones: ['.webp'] },
  { mime: 'application/pdf', extensiones: ['.pdf'] },
  {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extensiones: ['.docx'],
  },
  {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extensiones: ['.xlsx'],
  },
] as const;

export const ACCEPT_ADJUNTOS = TIPOS_ADJUNTO_PERMITIDOS.flatMap(({ mime, extensiones }) => [
  mime,
  ...extensiones,
]).join(',');
