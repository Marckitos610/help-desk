// Panel compacto de avisos recientes con listas independientes y desplazamiento interno.
import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/componentes/ui/button';
import { ScrollArea } from '@/componentes/ui/scroll-area';
import { Skeleton } from '@/componentes/ui/skeleton';
import { SheetTitle } from '@/componentes/ui/sheet';
import { ElementoNotificacion } from '@/componentes/notificaciones/ElementoNotificacion';
import { useMarcarTodasLeidas } from '@/ganchos/notificaciones/useMarcarTodasLeidas';
import { useNotificaciones } from '@/ganchos/notificaciones/useNotificaciones';
import { normalizarError } from '@/servicios/clienteHttp';

interface PropiedadesPanelNotificaciones {
  conteo: number;
  alCerrar: () => void;
  enSheet?: boolean;
}

export function PanelNotificaciones({
  conteo,
  alCerrar,
  enSheet = false,
}: PropiedadesPanelNotificaciones) {
  const [pestana, setPestana] = useState('todas');
  const soloNoLeidas = pestana === 'no-leidas';
  const filtros = useMemo(
    () => ({
      page: 0,
      size: 8,
      ...(soloNoLeidas ? { soloNoLeidas: true } : {}),
    }),
    [soloNoLeidas],
  );
  const consulta = useNotificaciones(filtros);
  const marcarTodas = useMarcarTodasLeidas();
  const titulo = enSheet ? (
    <SheetTitle id="titulo-panel-notificaciones" className="text-lg font-semibold">
      Notificaciones
    </SheetTitle>
  ) : (
    <h2 id="titulo-panel-notificaciones" className="text-lg font-semibold">
      Notificaciones
    </h2>
  );

  function manejarMarcarTodas(): void {
    marcarTodas.mutate(undefined, {
      onError: (error) => toast.error(normalizarError(error).mensaje),
    });
  }

  function manejarTeclasPestana(evento: KeyboardEvent<HTMLButtonElement>): void {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') {
      return;
    }
    evento.preventDefault();
    const botones = Array.from(
      evento.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    );
    const indiceActual = botones.indexOf(evento.currentTarget);
    const avance = evento.key === 'ArrowRight' ? 1 : -1;
    const siguiente = botones[(indiceActual + avance + botones.length) % botones.length];
    siguiente?.focus();
    if (siguiente?.value) {
      setPestana(siguiente.value);
    }
  }

  const resultados = (
    <ScrollArea className="min-h-0 flex-1">
      {consulta.isPending ? (
        <ul className="space-y-3 p-2" aria-label="Cargando notificaciones">
          {Array.from({ length: 5 }, (_, indice) => (
            <li className="space-y-2 rounded-md p-3" key={indice}>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-1/3" />
            </li>
          ))}
        </ul>
      ) : consulta.isError ? (
        <div className="flex flex-col items-center gap-3 p-6 text-center">
          <p className="text-sm text-destructive">{normalizarError(consulta.error).mensaje}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void consulta.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : consulta.data.content.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">
          {soloNoLeidas ? 'Estás al día' : 'No tienes notificaciones'}
        </p>
      ) : (
        <ul className="w-full divide-y divide-border" aria-busy={consulta.isFetching}>
          {consulta.data.content.map((notificacion) => (
            <ElementoNotificacion
              key={notificacion.id}
              notificacion={notificacion}
              alNavegar={alCerrar}
            />
          ))}
        </ul>
      )}
    </ScrollArea>
  );

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-popover"
      aria-labelledby="titulo-panel-notificaciones"
    >
      <header
        className={`flex shrink-0 items-start justify-between gap-3 border-b border-border bg-popover px-4 pb-3 pt-4 ${
          enSheet ? 'pr-10' : ''
        }`}
      >
        <div>{titulo}</div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-auto whitespace-normal text-xs"
          disabled={conteo === 0 || marcarTodas.isPending}
          onClick={manejarMarcarTodas}
        >
          <CheckCheck aria-hidden="true" />
          <span>Marcar todas como leídas</span>
        </Button>
      </header>

      <div
        className="mx-4 mt-3 grid shrink-0 grid-cols-2 rounded-md bg-muted p-1"
        role="tablist"
        aria-label="Filtrar notificaciones"
      >
        <Button
          id="pestana-todas-notificaciones"
          type="button"
          role="tab"
          aria-selected={pestana === 'todas'}
          aria-controls="panel-notificaciones"
          tabIndex={pestana === 'todas' ? 0 : -1}
          value="todas"
          variant={pestana === 'todas' ? 'default' : 'ghost'}
          onClick={() => setPestana('todas')}
          onKeyDown={manejarTeclasPestana}
        >
          Todas
        </Button>
        <Button
          id="pestana-no-leidas-notificaciones"
          type="button"
          role="tab"
          aria-selected={pestana === 'no-leidas'}
          aria-controls="panel-notificaciones"
          tabIndex={pestana === 'no-leidas' ? 0 : -1}
          value="no-leidas"
          variant={pestana === 'no-leidas' ? 'default' : 'ghost'}
          onClick={() => setPestana('no-leidas')}
          onKeyDown={manejarTeclasPestana}
        >
          No leídas ({conteo})
        </Button>
      </div>
      <div
        id="panel-notificaciones"
        role="tabpanel"
        aria-labelledby={
          pestana === 'todas' ? 'pestana-todas-notificaciones' : 'pestana-no-leidas-notificaciones'
        }
        className="mt-2 flex min-h-0 flex-1 flex-col"
      >
        {resultados}
      </div>

      <footer className="relative z-10 shrink-0 border-t border-border bg-popover p-4">
        <Button
          asChild
          type="button"
          variant="link"
          className="h-auto w-full justify-center p-0"
          onClick={alCerrar}
        >
          <Link to="/notificaciones">Ver todas las notificaciones</Link>
        </Button>
      </footer>
    </section>
  );
}
