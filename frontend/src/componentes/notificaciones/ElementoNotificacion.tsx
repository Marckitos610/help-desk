import { useNavigate } from 'react-router';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { CONFIGURACION_TIPO_NOTIFICACION } from '@/configuracion/tiposNotificacion';
import { Button } from '@/componentes/ui/button';
import { useMarcarLeida } from '@/ganchos/notificaciones/useMarcarLeida';
import { normalizarError } from '@/servicios/clienteHttp';
import type { Notificacion } from '@/tipos/notificaciones';

const REGEX_FOLIO = /^[A-Z0-9-]{3,30}$/;

function formatearTiempoRelativo(fecha: string): string {
  const diferencia = Date.parse(fecha) - Date.now();
  const segundos = Math.round(diferencia / 1000);
  const unidad: Intl.RelativeTimeFormatUnit =
    Math.abs(segundos) < 60
      ? 'second'
      : Math.abs(segundos) < 3600
        ? 'minute'
        : Math.abs(segundos) < 86_400
          ? 'hour'
          : 'day';
  const cantidad =
    unidad === 'second'
      ? segundos
      : unidad === 'minute'
        ? Math.round(segundos / 60)
        : unidad === 'hour'
          ? Math.round(segundos / 3600)
          : Math.round(segundos / 86_400);
  return new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' }).format(cantidad, unidad);
}

function formatearFechaExacta(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

interface PropiedadesElementoNotificacion {
  notificacion: Notificacion;
  alNavegar?: () => void;
}

export function ElementoNotificacion({ notificacion, alNavegar }: PropiedadesElementoNotificacion) {
  const navegar = useNavigate();
  const marcarLeida = useMarcarLeida();
  const configuracion = CONFIGURACION_TIPO_NOTIFICACION[notificacion.tipo];
  const Icono = configuracion.icono;

  function marcar(errorMensaje: string): void {
    marcarLeida.mutate(notificacion.id, {
      onError: (error) => toast.error(errorMensaje || normalizarError(error).mensaje),
    });
  }

  function activar(): void {
    if (!notificacion.leida) {
      marcar('');
    }
    if (notificacion.folio && REGEX_FOLIO.test(notificacion.folio)) {
      alNavegar?.();
      navegar(`/peticiones/${encodeURIComponent(notificacion.folio)}`);
    }
  }

  function marcarSoloLeida(): void {
    if (!notificacion.leida) {
      marcar(`No fue posible marcar "${notificacion.titulo}" como leída.`);
    }
  }

  return (
    <li
      className={`group flex w-full items-start gap-3 px-4 py-3 transition-colors hover:bg-accent ${
        notificacion.leida ? '' : 'bg-muted'
      }`}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={activar}
      >
        <Icono className={`mt-0.5 size-4 shrink-0 ${configuracion.claseColor}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{notificacion.titulo}</span>
          <span className="mt-1 line-clamp-2 block break-words text-sm text-muted-foreground">
            {notificacion.mensaje}
          </span>
          {notificacion.folio ? (
            <span className="mt-1 block truncate font-mono text-xs">{notificacion.folio}</span>
          ) : null}
          <time
            className="mt-1 block text-xs text-muted-foreground"
            dateTime={notificacion.fecha}
            title={formatearFechaExacta(notificacion.fecha)}
          >
            {formatearTiempoRelativo(notificacion.fecha)}
          </time>
        </span>
      </button>
      {!notificacion.leida ? (
        <div className="flex shrink-0 items-center gap-2">
          <span className="size-2 rounded-full bg-foreground" aria-hidden="true" title="No leída" />
          <span className="sr-only">No leída</span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="shrink-0 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
            aria-label={`Marcar como leída: ${notificacion.titulo}`}
            disabled={marcarLeida.isPending}
            onClick={marcarSoloLeida}
          >
            <Check aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </li>
  );
}
