// Menú de edición y cambio de estado lógico de una cuenta.
import { Pencil, Power } from 'lucide-react';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import { DropdownMenuItem } from '@/componentes/ui/dropdown-menu';
import type { UsuarioAdmin } from '@/tipos/usuarios';

interface PropiedadesAccionesUsuario {
  usuario: UsuarioAdmin;
  esUsuarioActual: boolean;
  onEditar: (usuario: UsuarioAdmin) => void;
  onCambiarEstado: (usuario: UsuarioAdmin) => void;
}

export function AccionesUsuario({
  usuario,
  esUsuarioActual,
  onEditar,
  onCambiarEstado,
}: PropiedadesAccionesUsuario) {
  const puedeCambiarEstado = !esUsuarioActual || !usuario.activo;

  return (
    <BotonAccionesFila etiqueta={`Acciones de ${usuario.nombreCompleto}`}>
      <DropdownMenuItem onSelect={() => onEditar(usuario)}>
        <Pencil aria-hidden="true" />
        Editar
      </DropdownMenuItem>
      {puedeCambiarEstado ? (
        <DropdownMenuItem onSelect={() => onCambiarEstado(usuario)}>
          <Power aria-hidden="true" />
          {usuario.activo ? 'Desactivar' : 'Activar'}
        </DropdownMenuItem>
      ) : null}
    </BotonAccionesFila>
  );
}
