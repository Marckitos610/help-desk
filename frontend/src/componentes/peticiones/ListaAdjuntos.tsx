// Lista archivos autenticados con descarga explícita y vista previa limitada a imágenes seguras.
import { FilaAdjunto } from '@/componentes/peticiones/FilaAdjunto';
import type { AdjuntoMeta } from '@/tipos/peticiones';

interface PropiedadesListaAdjuntos {
  folio: string;
  adjuntos: AdjuntoMeta[];
}

export function ListaAdjuntos({ folio, adjuntos }: PropiedadesListaAdjuntos) {
  if (adjuntos.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay archivos adjuntos.</p>;
  }

  return (
    <ul className="space-y-3">
      {adjuntos.map((adjunto) => (
        <FilaAdjunto key={adjunto.id} folio={folio} adjunto={adjunto} />
      ))}
    </ul>
  );
}
