// Panel responsivo y accesible para filtros secundarios y búsqueda persistente.
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { Badge } from '@/componentes/ui/badge';
import { Button } from '@/componentes/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/componentes/ui/collapsible';
import { Input } from '@/componentes/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/componentes/ui/sheet';
import { useEsMovil } from '@/hooks/useEsMovil';

export interface FiltroActivo {
  clave: string;
  etiqueta: string;
  valor: string;
  onQuitar: () => void;
}

export interface BusquedaBarraFiltros {
  valor: string;
  onChange: (valor: string) => void;
  placeholder: string;
}

interface PropiedadesBarraFiltros {
  busqueda?: BusquedaBarraFiltros;
  filtrosActivos: FiltroActivo[];
  onLimpiar: () => void;
  children: ReactNode;
  accionesExtra?: ReactNode;
}

export function BarraFiltros({
  busqueda,
  filtrosActivos,
  onLimpiar,
  children,
  accionesExtra,
}: PropiedadesBarraFiltros) {
  const esMovil = useEsMovil();
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const idPanel = `panel-filtros-${id}`;
  const referenciaBoton = useRef<HTMLButtonElement>(null);
  const referenciaPanel = useRef<HTMLDivElement>(null);

  const enfocarPrimerControl = useCallback((): void => {
    window.requestAnimationFrame(() => {
      referenciaPanel.current
        ?.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not(:disabled),button[role="combobox"]:not(:disabled),select:not(:disabled),textarea:not(:disabled)',
        )
        ?.focus();
    });
  }, []);

  function cerrarPanel(): void {
    setAbierto(false);
    window.requestAnimationFrame(() => referenciaBoton.current?.focus());
  }

  useEffect(() => {
    if (abierto && !esMovil) {
      enfocarPrimerControl();
    }
  }, [abierto, enfocarPrimerControl, esMovil]);

  function limpiarFiltros(): void {
    onLimpiar();
  }

  const control = (
    <Button
      ref={referenciaBoton}
      type="button"
      variant="outline"
      className="h-9 w-full justify-between sm:w-auto"
      aria-controls={idPanel}
      aria-expanded={abierto}
    >
      <span className="inline-flex items-center gap-2">
        <SlidersHorizontal aria-hidden="true" />
        Filtros
        {filtrosActivos.length > 0 ? (
          <Badge variant="secondary">{filtrosActivos.length}</Badge>
        ) : null}
      </span>
      <ChevronDown
        aria-hidden="true"
        className={`ml-2 size-4 transition-transform ${abierto ? 'rotate-180' : ''}`}
      />
    </Button>
  );

  const contenidoPanel = (
    <div ref={referenciaPanel} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {children}
    </div>
  );

  return (
    <Collapsible open={!esMovil && abierto} onOpenChange={setAbierto} className="space-y-3">
      <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center">
        {busqueda ? (
          <div className="relative min-w-0 flex-1 md:max-w-md">
            <label htmlFor={`busqueda-${id}`} className="sr-only">
              Buscar
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`busqueda-${id}`}
              className="h-9 pl-9 pr-10"
              type="search"
              value={busqueda.valor}
              placeholder={busqueda.placeholder}
              onChange={(evento) => busqueda.onChange(evento.currentTarget.value)}
            />
            {busqueda.valor ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-9 w-9"
                aria-label="Borrar búsqueda"
                onClick={() => busqueda.onChange('')}
              >
                <X aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        ) : null}
        <div className="flex min-w-0 flex-wrap items-center gap-2 md:ml-auto">
          {esMovil ? (
            <Sheet open={abierto} onOpenChange={setAbierto}>
              <SheetTrigger asChild>{control}</SheetTrigger>
              <SheetContent
                id={idPanel}
                side="bottom"
                className="flex max-h-[85vh] flex-col gap-0 overflow-hidden rounded-t-xl px-4 pb-0"
                onOpenAutoFocus={(evento) => {
                  evento.preventDefault();
                  enfocarPrimerControl();
                }}
              >
                <SheetHeader className="pb-4 text-left">
                  <SheetTitle>Filtros</SheetTitle>
                  <SheetDescription>
                    Elige los criterios y consulta los resultados.
                  </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto py-1">{contenidoPanel}</div>
                <div className="sticky bottom-0 flex gap-2 border-t border-border bg-background py-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={limpiarFiltros}
                  >
                    Limpiar
                  </Button>
                  <Button type="button" className="flex-1" onClick={cerrarPanel}>
                    Ver resultados
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <CollapsibleTrigger asChild>{control}</CollapsibleTrigger>
          )}
          {accionesExtra}
        </div>
      </div>
      {esMovil ? null : (
        <CollapsibleContent
          id={idPanel}
          className="rounded-lg border border-border bg-card p-4 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2"
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') {
              evento.preventDefault();
              cerrarPanel();
            }
          }}
        >
          <div className="space-y-4">
            {contenidoPanel}
            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="ghost" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
              <Button type="button" variant="outline" onClick={cerrarPanel}>
                Cerrar
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      )}
      {filtrosActivos.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtros activos"
        >
          {filtrosActivos.map((filtro) => (
            <span
              key={filtro.clave}
              className="inline-flex min-w-0 items-center gap-1 rounded-full border border-border bg-muted py-1 pl-3 pr-1 text-xs text-muted-foreground"
            >
              <span className="truncate">
                {filtro.etiqueta}: {filtro.valor}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 shrink-0 rounded-full"
                aria-label={`Quitar filtro ${filtro.etiqueta}: ${filtro.valor}`}
                onClick={filtro.onQuitar}
              >
                <X aria-hidden="true" className="size-3" />
              </Button>
            </span>
          ))}
          <Button type="button" variant="link" size="sm" onClick={limpiarFiltros}>
            Limpiar todo
          </Button>
        </div>
      ) : null}
    </Collapsible>
  );
}
