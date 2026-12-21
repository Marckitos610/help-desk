// Insignia accesible y consistente para el estado activo o inactivo de un registro.
import { Badge } from '@/componentes/ui/badge';

interface PropiedadesInsigniaEstado {
  activo: boolean;
}

export function InsigniaEstado({ activo }: PropiedadesInsigniaEstado) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span
        className={`size-1.5 rounded-full ${activo ? 'bg-foreground' : 'bg-muted-foreground'}`}
        aria-hidden="true"
      />
      {activo ? 'Activo' : 'Inactivo'}
    </Badge>
  );
}
