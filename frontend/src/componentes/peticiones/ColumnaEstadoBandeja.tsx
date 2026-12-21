// Columna de estado con paginación incremental independiente para la vista operativa.
import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@/componentes/ui/button';
import { Skeleton } from '@/componentes/ui/skeleton';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import { claves } from '@/configuracion/clavesConsulta';
import { TarjetaPeticionBandeja } from '@/componentes/peticiones/TarjetaPeticionBandeja';
import { listarBandeja } from '@/servicios/peticiones/peticionesServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import type { EstadoPeticion, FiltrosConteoEstadosBandeja } from '@/tipos/peticiones';

interface PropiedadesColumnaEstadoBandeja {
  estado: EstadoPeticion;
  filtros: FiltrosConteoEstadosBandeja;
  conteo: number;
}

export function ColumnaEstadoBandeja({ estado, filtros, conteo }: PropiedadesColumnaEstadoBandeja) {
  const { Icono } = ESTADOS_PETICION[estado];
  const bordeEstado: Record<EstadoPeticion, string> = {
    ABIERTA: 'border-t-primary',
    EN_REVISION: 'border-t-accent-foreground',
    EN_PROCESO: 'border-t-sidebar-primary',
    EN_ESPERA: 'border-t-advertencia',
    RESUELTA: 'border-t-exito',
    CERRADA: 'border-t-muted-foreground',
  };
  const consulta = useInfiniteQuery({
    queryKey: [
      ...claves.peticiones.bandeja({ ...filtros, estado, page: 0, size: 20 }),
      'estado-columna',
    ],
    queryFn: ({ pageParam }) =>
      listarBandeja({ ...filtros, estado, page: pageParam, size: 5, orden: 'VENCIMIENTO_ASC' }),
    initialPageParam: 0,
    getNextPageParam: (ultimaPagina) => (ultimaPagina.last ? undefined : ultimaPagina.page + 1),
  });
  const [limite, setLimite] = useState(5);
  const [cerradaExpandida, setCerradaExpandida] = useState(estado !== 'CERRADA');
  const peticiones = consulta.data?.pages.flatMap((pagina) => pagina.content) ?? [];

  useEffect(() => {
    if (limite > peticiones.length && consulta.hasNextPage && !consulta.isFetchingNextPage) {
      void consulta.fetchNextPage();
    }
  }, [consulta, limite, peticiones.length]);

  function mostrarMas(): void {
    setLimite((actual) => actual + 5);
  }

  return (
    <section
      aria-labelledby={`columna-estado-${estado}`}
      className="min-w-0 rounded-lg border border-border bg-muted"
    >
      <header
        className={`flex shrink-0 items-center gap-2 border-b border-t-[3px] border-border bg-muted p-3 ${bordeEstado[estado]}`}
      >
        <Icono className="size-4 shrink-0" aria-hidden="true" />
        <h2 id={`columna-estado-${estado}`} className="min-w-0 flex-1 truncate font-medium">
          {ESTADOS_PETICION[estado].etiqueta}
        </h2>
        <span
          className="rounded-full bg-background px-2 py-0.5 text-xs tabular-nums"
          aria-label={`${conteo} peticiones`}
        >
          {conteo}
        </span>
      </header>
      {estado === 'CERRADA' && !cerradaExpandida ? (
        <div className="p-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setCerradaExpandida(true)}
          >
            Mostrar cerradas
          </Button>
        </div>
      ) : (
        <div className="space-y-2 p-2 sm:p-3">
          {consulta.isPending ? (
            Array.from({ length: 3 }, (_, indice) => (
              <Skeleton key={indice} className="h-20 w-full" />
            ))
          ) : consulta.isError ? (
            <div className="space-y-2 text-sm" role="alert">
              <p className="text-destructive">{normalizarError(consulta.error).mensaje}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void consulta.refetch()}
              >
                Reintentar
              </Button>
            </div>
          ) : peticiones.length === 0 ? (
            <p className="py-2 text-center text-xs text-muted-foreground">Sin peticiones</p>
          ) : (
            peticiones
              .slice(0, limite)
              .map((peticion) => (
                <TarjetaPeticionBandeja key={peticion.folio} peticion={peticion} compacta />
              ))
          )}
          {conteo > limite ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={consulta.isFetchingNextPage}
              onClick={mostrarMas}
            >
              {consulta.isFetchingNextPage
                ? 'Cargando…'
                : `Ver ${Math.max(0, conteo - limite)} más`}
            </Button>
          ) : null}
        </div>
      )}
    </section>
  );
}
