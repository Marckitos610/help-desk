// Comparte fotos y portadas efímeras entre el perfil propio y los perfiles públicos.
export interface AparienciaPerfil {
  foto: string | null;
  portada: string;
}

const APARIENCIAS = new Map<number, AparienciaPerfil>();

export function obtenerAparienciaPerfil(usuarioId: number): AparienciaPerfil {
  return (
    APARIENCIAS.get(usuarioId) ?? {
      foto: null,
      portada: 'bg-gradient-to-r from-primary to-primary/60',
    }
  );
}

export function guardarAparienciaPerfil(usuarioId: number, apariencia: AparienciaPerfil): void {
  APARIENCIAS.set(usuarioId, apariencia);
}

export function limpiarAparienciaPerfil(usuarioId: number): void {
  const apariencia = APARIENCIAS.get(usuarioId);
  if (apariencia?.foto?.startsWith('blob:')) URL.revokeObjectURL(apariencia.foto);
  if (apariencia?.portada.startsWith('blob:')) URL.revokeObjectURL(apariencia.portada);
  APARIENCIAS.delete(usuarioId);
}
