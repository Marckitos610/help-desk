// Presenta el área de un tipo e identifica si ya no está activa.
import type { AreaAdmin } from '@/tipos/catalogos';

interface PropiedadesNombreAreaTipo {
  area: AreaAdmin | undefined;
}

export function NombreAreaTipo({ area }: PropiedadesNombreAreaTipo) {
  if (!area) {
    return <span className="text-sm text-muted-foreground">Área no disponible</span>;
  }
  return (
    <span className="flex flex-col">
      <span>{area.nombre}</span>
      {!area.activo ? <span className="text-xs text-muted-foreground">Área inactiva</span> : null}
    </span>
  );
}
