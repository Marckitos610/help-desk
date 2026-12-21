// Menú de acciones disponibles para un tipo de incidencia.
import { Pencil, Power } from 'lucide-react';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import { DropdownMenuItem } from '@/componentes/ui/dropdown-menu';
import type { TipoIncidenciaAdmin } from '@/tipos/catalogos';

interface PropiedadesAccionesTipoIncidencia {
  tipo: TipoIncidenciaAdmin;
  onEditar: (tipo: TipoIncidenciaAdmin) => void;
  onCambiarEstado: (tipo: TipoIncidenciaAdmin) => void;
}

export function AccionesTipoIncidencia({
  tipo,
  onEditar,
  onCambiarEstado,
}: PropiedadesAccionesTipoIncidencia) {
  return (
    <BotonAccionesFila etiqueta={`Acciones de ${tipo.nombre}`}>
      <DropdownMenuItem onSelect={() => onEditar(tipo)}>
        <Pencil aria-hidden="true" />
        Editar
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onCambiarEstado(tipo)}>
        <Power aria-hidden="true" />
        {tipo.activo ? 'Desactivar' : 'Activar'}
      </DropdownMenuItem>
    </BotonAccionesFila>
  );
}
