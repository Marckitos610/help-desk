// Insignia accesible con la etiqueta y descripción centralizadas del estado de una petición.
import { Badge } from '@/componentes/ui/badge';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import type { EstadoPeticion } from '@/tipos/peticiones';

interface PropiedadesInsigniaEstadoPeticion {
  estado: EstadoPeticion;
}

export function InsigniaEstadoPeticion({ estado }: PropiedadesInsigniaEstadoPeticion) {
  const definicion = ESTADOS_PETICION[estado];
  const Icono = definicion.Icono;
  const estiloEstado: Record<EstadoPeticion, string> = {
    ABIERTA: 'border-primary/20 bg-primary/10 text-accent-foreground',
    EN_REVISION: 'border-accent bg-accent text-accent-foreground',
    EN_PROCESO: 'border-sidebar-accent bg-sidebar-accent text-sidebar-accent-foreground',
    EN_ESPERA: 'border-advertencia/30 bg-advertencia/10 text-advertencia-foreground',
    RESUELTA: 'border-exito/30 bg-exito/10 text-exito',
    CERRADA: 'border-border bg-muted text-muted-foreground',
  };

  return (
    <Badge
      variant="outline"
      className={`whitespace-nowrap ${estiloEstado[estado]}`}
      title={definicion.descripcion}
    >
      <Icono className="mr-1.5 size-3.5 shrink-0" aria-hidden="true" />
      {definicion.etiqueta}
    </Badge>
  );
}
