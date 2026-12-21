// Presenta el color del catálogo y el nombre de una prioridad.
import { MuestraColor } from '@/componentes/comunes/MuestraColor';
import type { PrioridadCatalogo } from '@/tipos/catalogos';

interface PropiedadesInsigniaPrioridad {
  prioridad: Pick<PrioridadCatalogo, 'nombre' | 'colorHex'>;
}

export function InsigniaPrioridad({ prioridad }: PropiedadesInsigniaPrioridad) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <MuestraColor colorHex={prioridad.colorHex} />
      <span>{prioridad.nombre}</span>
    </span>
  );
}
