// Buscador global accesible para peticiones, áreas y personas.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { LoaderCircle, RotateCw, Search } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';
import { Dialog, DialogContent, DialogTitle } from '@/componentes/ui/dialog';
import { useDebounce } from '@/ganchos/useDebounce';
import { buscar } from '@/servicios/busquedaServicio';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';

export function BusquedaGlobal() {
  const [abierta, setAbierta] = useState(false);
  const [movil, setMovil] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [seleccion, setSeleccion] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const consultaDebounceada = useDebounce(consulta.trim(), 300);
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const consultaActiva = abierta && consultaDebounceada.length >= 2;
  const consultaPareceFolio = /^[A-Z]{2,}-?\d+$/i.test(consultaDebounceada);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['busqueda-global', consultaDebounceada],
    queryFn: ({ signal }) => buscar(consultaDebounceada, signal),
    enabled: consultaActiva,
    staleTime: 15_000,
  });
  const elementos = useMemo(() => {
    const peticiones = data?.peticiones ?? [];
    const areas = data?.areas ?? [];
    const personas = data?.personas ?? [];
    const grupos = [
      ...peticiones.map((item) => ({ tipo: 'peticion' as const, item })),
      ...areas.map((item) => ({ tipo: 'area' as const, item })),
      ...personas.map((item) => ({ tipo: 'persona' as const, item })),
    ];
    return consultaPareceFolio
      ? [
          ...grupos.filter((fila) => fila.tipo === 'peticion'),
          ...grupos.filter((fila) => fila.tipo !== 'peticion'),
        ]
      : grupos;
  }, [data, consultaPareceFolio]);
  const idLista = movil ? 'busqueda-lista-movil' : 'busqueda-lista';

  useEffect(() => {
    if (abierta) window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [abierta, movil]);

  useEffect(() => {
    const atajo = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        setMovil(window.matchMedia('(max-width: 767px)').matches);
        setAbierta(true);
      }
    };
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, []);

  useEffect(() => {
    if (consulta.trim().length >= 2) {
      void queryClient.cancelQueries({ queryKey: ['busqueda-global'] });
    }
  }, [consulta, queryClient]);

  const indiceSeleccionado = Math.min(seleccion, elementos.length - 1);
  const elementoActivo = elementos[indiceSeleccionado];
  const idActivo = elementoActivo
    ? `busqueda-${elementoActivo.tipo}-${indiceSeleccionado}`
    : undefined;
  const destinoSeleccionado = () => {
    const seleccionado = elementos[indiceSeleccionado];
    if (!seleccionado) return;
    if (seleccionado.tipo === 'peticion')
      navegar(`/peticiones/${encodeURIComponent(seleccionado.item.folio)}`);
    if (seleccionado.tipo === 'area') navegar(`/bandeja?areaId=${seleccionado.item.id}`);
    if (seleccionado.tipo === 'persona') navegar(`/usuarios/${seleccionado.item.id}/perfil`);
    setAbierta(false);
  };

  const manejarTeclas = (evento: ReactKeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      setAbierta(false);
    } else if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      setSeleccion((actual) => Math.min(actual + 1, elementos.length - 1));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setSeleccion((actual) => Math.max(actual - 1, 0));
    } else if (evento.key === 'Enter') {
      evento.preventDefault();
      destinoSeleccionado();
    }
  };

  const input = (
    <div className="relative w-full">
      <Search
        aria-hidden="true"
        className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={inputRef}
        value={consulta}
        onChange={(evento) => setConsulta(evento.target.value)}
        onFocus={() => setAbierta(true)}
        onKeyDown={manejarTeclas}
        role="combobox"
        aria-label="Buscar folio, área o persona"
        aria-expanded={abierta && consultaActiva}
        aria-controls={idLista}
        aria-activedescendant={idActivo}
        aria-autocomplete="list"
        placeholder="Buscar folio, área o persona…"
        className="h-9 pl-9 pr-20"
      />
      {!movil && (
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          Ctrl K / ⌘K
        </kbd>
      )}
      {abierta && consultaActiva && (
        <div
          id={idLista}
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="absolute left-0 right-0 top-11 z-50 max-h-[min(70vh,32rem)] overflow-y-auto rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md"
        >
          {isFetching && (
            <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" /> Buscando…
            </p>
          )}
          {!isFetching && isError && (
            <div className="flex items-center justify-between gap-2 p-3 text-sm">
              <span>No se pudo completar la búsqueda.</span>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>
                <RotateCw className="mr-1 size-4" /> Reintentar
              </Button>
            </div>
          )}
          {!isFetching && !isError && elementos.length === 0 && (
            <p className="p-3 text-sm text-muted-foreground">Sin resultados.</p>
          )}
          {!isFetching && !isError && data && (
            <>
              {data.peticiones.length > 0 && (
                <Grupo titulo="Peticiones">
                  {data.peticiones.map((item) => {
                    const indice = elementos.findIndex(
                      (fila) => fila.tipo === 'peticion' && fila.item.folio === item.folio,
                    );
                    return (
                      <button
                        key={item.folio}
                        type="button"
                        id={`busqueda-peticion-${indice}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={indiceSeleccionado === indice}
                        onMouseEnter={() => setSeleccion(indice)}
                        onClick={() => {
                          navegar(`/peticiones/${encodeURIComponent(item.folio)}`);
                          setAbierta(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded px-2 py-2 text-left text-sm hover:bg-accent aria-selected:bg-accent"
                      >
                        <span className="min-w-0">
                          <strong>{item.folio}</strong>
                          <span className="ml-2 truncate text-muted-foreground">{item.asunto}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {item.areaNombre}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs">
                          {ESTADOS_PETICION[item.estado]?.etiqueta ?? item.estado}
                        </span>
                      </button>
                    );
                  })}
                </Grupo>
              )}
              {data.areas.length > 0 && (
                <Grupo titulo="Áreas">
                  {data.areas.map((item) => {
                    const indice = elementos.findIndex(
                      (fila) => fila.tipo === 'area' && fila.item.id === item.id,
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        id={`busqueda-area-${indice}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={indiceSeleccionado === indice}
                        onMouseEnter={() => setSeleccion(indice)}
                        onClick={() => {
                          navegar(`/bandeja?areaId=${item.id}`);
                          setAbierta(false);
                        }}
                        className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-sm hover:bg-accent aria-selected:bg-accent"
                      >
                        <span>{item.nombre}</span>
                        <span className="text-xs text-muted-foreground">
                          {item.peticionesAbiertas} abiertas
                        </span>
                      </button>
                    );
                  })}
                </Grupo>
              )}
              {data.personas.length > 0 && (
                <Grupo titulo="Personas">
                  {data.personas.map((item) => {
                    const indice = elementos.findIndex(
                      (fila) => fila.tipo === 'persona' && fila.item.id === item.id,
                    );
                    return (
                      <EnlacePerfil
                        key={item.id}
                        id={`busqueda-persona-${indice}`}
                        role="option"
                        tabIndex={-1}
                        ariaSelected={indiceSeleccionado === indice}
                        onMouseEnter={() => setSeleccion(indice)}
                        onClick={() => setAbierta(false)}
                        persona={item}
                        foto={item.foto}
                        complemento={[item.area?.nombre, item.rol.nombre]
                          .filter(Boolean)
                          .join(' · ')}
                        className="w-full px-2 py-2 text-sm hover:bg-accent aria-selected:bg-accent"
                      />
                    );
                  })}
                </Grupo>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="mx-auto hidden w-full min-w-0 max-w-xl flex-1 md:block">{input}</div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Abrir búsqueda"
        className="md:hidden"
        onClick={() => {
          setMovil(true);
          setAbierta(true);
        }}
      >
        <Search aria-hidden="true" />
      </Button>
      <Dialog
        open={movil && abierta}
        onOpenChange={(open) => {
          if (!open) setAbierta(false);
        }}
      >
        <DialogContent className="fixed left-0 top-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 rounded-none p-4 sm:hidden">
          <DialogTitle className="sr-only">Buscar</DialogTitle>
          {input}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={titulo} className="py-1">
      <p className="px-2 pb-1 pt-2 text-xs font-semibold text-muted-foreground">{titulo}</p>
      {children}
    </div>
  );
}
