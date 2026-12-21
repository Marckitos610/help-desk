// Presenta un adjunto individual y nunca renderiza contenido SVG o HTML en línea.
import { useCallback, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/componentes/ui/button';
import { claves } from '@/configuracion/clavesConsulta';
import { descargarAdjunto } from '@/servicios/peticiones/peticionesServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import type { AdjuntoMeta } from '@/tipos/peticiones';
import { descargarBlob } from '@/utilidades/descargas';
import { formatearTamano } from '@/utilidades/archivos';
import { nombreCortoPersona } from '@/utilidades/usuario';

const TIPOS_IMAGEN_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface PropiedadesFilaAdjunto {
  folio: string;
  adjunto: AdjuntoMeta;
}

function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export function FilaAdjunto({ folio, adjunto }: PropiedadesFilaAdjunto) {
  const [descargando, setDescargando] = useState(false);
  const urlVistaPrevia = useRef<string | null>(null);
  const esImagenPermitida = TIPOS_IMAGEN_PERMITIDOS.has(adjunto.tipoMime);
  const consultaBlob = useQuery({
    queryKey: claves.peticiones.adjunto(folio, adjunto.id),
    queryFn: () => descargarAdjunto(folio, adjunto.id),
    enabled: esImagenPermitida,
    staleTime: Infinity,
  });
  const blobVistaPrevia = consultaBlob.data;
  const puedeMostrarVistaPrevia =
    esImagenPermitida &&
    blobVistaPrevia !== undefined &&
    TIPOS_IMAGEN_PERMITIDOS.has(blobVistaPrevia.type) &&
    blobVistaPrevia.type === adjunto.tipoMime;
  const asignarVistaPrevia = useCallback(
    (imagen: HTMLImageElement | null) => {
      if (urlVistaPrevia.current) {
        URL.revokeObjectURL(urlVistaPrevia.current);
        urlVistaPrevia.current = null;
      }
      if (imagen && puedeMostrarVistaPrevia && blobVistaPrevia) {
        const url = URL.createObjectURL(blobVistaPrevia);
        urlVistaPrevia.current = url;
        imagen.src = url;
      }
    },
    [blobVistaPrevia, puedeMostrarVistaPrevia],
  );

  async function descargar(): Promise<void> {
    setDescargando(true);
    try {
      const blob = blobVistaPrevia ?? (await descargarAdjunto(folio, adjunto.id));
      descargarBlob(blob, adjunto.nombre);
    } catch (error: unknown) {
      toast.error(normalizarError(error).mensaje);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <li className="flex min-w-0 items-center gap-3 rounded-md border border-border p-3">
      {puedeMostrarVistaPrevia ? (
        <img
          ref={asignarVistaPrevia}
          alt={`Vista previa de ${adjunto.nombre}`}
          className="size-12 shrink-0 rounded object-cover"
        />
      ) : esImagenPermitida ? (
        <ImageIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      ) : (
        <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={adjunto.nombre}>
          {adjunto.nombre}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatearTamano(adjunto.tamanoBytes)} · {nombreCortoPersona(adjunto.autor)}
        </p>
        <time
          className="text-xs text-muted-foreground"
          dateTime={adjunto.fechaCarga}
          title={formatearFecha(adjunto.fechaCarga)}
        >
          {formatearFecha(adjunto.fechaCarga)}
        </time>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={descargando}
        aria-label={`Descargar ${adjunto.nombre}`}
        onClick={() => void descargar()}
      >
        {descargando ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Download aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Descargar</span>
      </Button>
    </li>
  );
}
