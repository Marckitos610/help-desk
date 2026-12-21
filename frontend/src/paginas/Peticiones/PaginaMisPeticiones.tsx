// Lista paginada y filtrable de las peticiones del usuario autenticado.
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { Switch } from '@/componentes/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { SelectorFecha } from '@/componentes/comunes/SelectorFecha';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { InsigniaEstadoPeticion } from '@/componentes/peticiones/InsigniaEstadoPeticion';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import { IndicadorVencimiento } from '@/componentes/peticiones/IndicadorVencimiento';
import { claves } from '@/configuracion/clavesConsulta';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import { filtrosMisPeticionesEsquema } from '@/esquemas/peticionEsquema';
import { useMisPeticiones } from '@/ganchos/peticiones/useMisPeticiones';
import { useDebounce } from '@/ganchos/useDebounce';
import { listarActivas as listarPrioridadesActivas } from '@/servicios/catalogos/prioridadesServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { aaaaMmDdAFecha, fechaAAaaaMmDd } from '@/utilidades/fechas';
import type {
  EstadoPeticion,
  FiltrosMisPeticiones,
  GrupoEstadoPeticion,
  PeticionResumen,
} from '@/tipos/peticiones';

const GRUPOS_RAPIDOS: { valor: GrupoEstadoPeticion; etiqueta: string }[] = [
  { valor: 'TODAS', etiqueta: 'Todas' },
  { valor: 'EN_CURSO', etiqueta: 'En curso' },
  { valor: 'RESUELTAS', etiqueta: 'Resueltas' },
  { valor: 'CERRADAS', etiqueta: 'Cerradas' },
];
const FORMATO_FECHA_CORTA = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

const ESTADOS: EstadoPeticion[] = [
  'ABIERTA',
  'EN_REVISION',
  'EN_PROCESO',
  'EN_ESPERA',
  'RESUELTA',
  'CERRADA',
];

const esquemaPagina = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
const esquemaTamano = z.enum(['10', '20', '50']).transform(Number);
const esquemaEnteroPositivo = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive());
const esquemaBusqueda = z.string().trim().min(1).max(120);
const esquemaEstado = z.enum(ESTADOS);
const esquemaGrupo = z.enum(['TODAS', 'EN_CURSO', 'RESUELTAS', 'CERRADAS']);
const esquemaFecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((valor) => aaaaMmDdAFecha(valor) !== undefined);
const esquemaBooleano = z.literal('true');

function leerParametro<T>(
  parametros: URLSearchParams,
  clave: string,
  esquema: z.ZodType<T>,
): T | undefined {
  const valor = parametros.get(clave);
  if (valor === null) {
    return undefined;
  }
  const resultado = esquema.safeParse(valor);
  return resultado.success ? resultado.data : undefined;
}

function fechaDesdeIso(valor: string | undefined, final: boolean): string | undefined {
  if (!valor) {
    return undefined;
  }
  const fecha = aaaaMmDdAFecha(valor);
  if (!fecha) {
    return undefined;
  }
  // Pendiente de confirmar con backend: "hasta" incluye el día completo; se envía el final local del día.
  fecha.setHours(final ? 23 : 0, final ? 59 : 0, final ? 59 : 0, final ? 999 : 0);
  return fecha.toISOString();
}

function formatearFechaHora(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

function leerFiltros(parametros: URLSearchParams): {
  filtros: FiltrosMisPeticiones;
  desdeCampo: string;
  hastaCampo: string;
} {
  const desdeLeido = leerParametro(parametros, 'desde', esquemaFecha);
  const hastaLeido = leerParametro(parametros, 'hasta', esquemaFecha);
  const rangoValido = !desdeLeido || !hastaLeido || desdeLeido <= hastaLeido;
  const desdeCampo = rangoValido ? (desdeLeido ?? '') : '';
  const hastaCampo = rangoValido ? (hastaLeido ?? '') : '';
  const estado = leerParametro(parametros, 'estado', esquemaEstado);
  const grupoEstado = estado
    ? 'TODAS'
    : (leerParametro(parametros, 'grupoEstado', esquemaGrupo) ?? 'TODAS');

  return {
    filtros: filtrosMisPeticionesEsquema.parse({
      page: leerParametro(parametros, 'page', esquemaPagina) ?? 0,
      size: leerParametro(parametros, 'size', esquemaTamano) ?? 10,
      ...(leerParametro(parametros, 'search', esquemaBusqueda)
        ? { search: leerParametro(parametros, 'search', esquemaBusqueda) }
        : {}),
      ...(estado ? { estado } : {}),
      grupoEstado,
      ...(leerParametro(parametros, 'areaId', esquemaEnteroPositivo)
        ? { areaId: leerParametro(parametros, 'areaId', esquemaEnteroPositivo) }
        : {}),
      ...(leerParametro(parametros, 'prioridadId', esquemaEnteroPositivo)
        ? { prioridadId: leerParametro(parametros, 'prioridadId', esquemaEnteroPositivo) }
        : {}),
      ...(desdeCampo ? { desde: fechaDesdeIso(desdeCampo, false) } : {}),
      ...(hastaCampo ? { hasta: fechaDesdeIso(hastaCampo, true) } : {}),
      ...(leerParametro(parametros, 'soloVencidas', esquemaBooleano) ? { soloVencidas: true } : {}),
      ...(leerParametro(parametros, 'soloPorEvaluar', esquemaBooleano)
        ? { soloPorEvaluar: true }
        : {}),
    }),
    desdeCampo,
    hastaCampo,
  };
}

function nombreEstado(estado: EstadoPeticion): string {
  return ESTADOS_PETICION[estado].etiqueta;
}

function formatearFechaCorta(valor: string): string {
  const fecha = aaaaMmDdAFecha(valor);
  return fecha ? FORMATO_FECHA_CORTA.format(fecha) : valor;
}

function filaPeticion(
  peticion: PeticionResumen,
  activar: (folio: string) => void,
  onKeyDown: (evento: KeyboardEvent<HTMLTableRowElement>, folio: string) => void,
) {
  return (
    <TableRow
      key={peticion.folio}
      tabIndex={0}
      role="link"
      aria-label={`Ver petición ${peticion.folio}: ${peticion.asunto}`}
      className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={(evento) => {
        if (!(evento.target instanceof Element) || !evento.target.closest('a,button')) {
          activar(peticion.folio);
        }
      }}
      onKeyDown={(evento) => onKeyDown(evento, peticion.folio)}
    >
      <TableCell className="whitespace-nowrap py-2.5">
        <Link
          to={`/peticiones/${encodeURIComponent(peticion.folio)}`}
          className="font-mono text-xs font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {peticion.folio}
        </Link>
      </TableCell>
      <TableCell className="max-w-56 py-2.5">
        <span className="block truncate font-medium" title={peticion.asunto}>
          {peticion.asunto}
        </span>
      </TableCell>
      <TableCell className="py-2.5">
        <span className="block truncate">{peticion.area.nombre}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {peticion.tipoIncidencia.nombre}
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap py-2.5">
        <InsigniaPrioridad prioridad={peticion.prioridad} />
      </TableCell>
      <TableCell className="whitespace-nowrap py-2.5">
        <InsigniaEstadoPeticion estado={peticion.estado} />
      </TableCell>
      <TableCell className="whitespace-nowrap py-2.5">
        <IndicadorVencimiento
          fechaCreacion={peticion.fechaCreacion}
          fechaVencimiento={peticion.fechaVencimiento}
          estado={peticion.estado}
          tiempoObjetivoMinutos={peticion.prioridad.tiempoObjetivoMinutos}
        />
      </TableCell>
      <TableCell className="whitespace-nowrap py-2.5">
        {formatearFechaHora(peticion.fechaActualizacion)}
      </TableCell>
    </TableRow>
  );
}

export function PaginaMisPeticiones() {
  const navegar = useNavigate();
  const [parametros, setParametros] = useSearchParams();
  const { filtros, desdeCampo, hastaCampo } = useMemo(() => leerFiltros(parametros), [parametros]);
  const busquedaUrl = filtros.search ?? '';
  const [busqueda, setBusqueda] = useState(filtros.search ?? '');
  const [busquedaUrlAnterior, setBusquedaUrlAnterior] = useState(busquedaUrl);
  if (busquedaUrl !== busquedaUrlAnterior) {
    setBusquedaUrlAnterior(busquedaUrl);
    setBusqueda(busquedaUrl);
  }
  const busquedaDebounceada = useDebounce(busqueda, 300);
  const desdeFecha = aaaaMmDdAFecha(desdeCampo);
  const hastaFecha = aaaaMmDdAFecha(hastaCampo);
  const hoy = new Date();
  hoy.setHours(23, 59, 59, 999);
  const maximoPeriodo = hastaFecha && hastaFecha < hoy ? hastaFecha : hoy;
  const consultaPeticiones = useMisPeticiones(filtros);
  const consultaAreas = useQuery({
    queryKey: claves.catalogos.areas(),
    queryFn: listarAreasActivas,
  });
  const consultaPrioridades = useQuery({
    queryKey: claves.catalogos.prioridades(),
    queryFn: listarPrioridadesActivas,
  });
  const grupoActivo = filtros.grupoEstado ?? 'TODAS';
  const filtrosActivos =
    Boolean(filtros.search) ||
    Boolean(filtros.estado) ||
    grupoActivo !== 'TODAS' ||
    Boolean(filtros.areaId) ||
    Boolean(filtros.prioridadId) ||
    Boolean(filtros.desde) ||
    Boolean(filtros.hasta) ||
    Boolean(filtros.soloVencidas) ||
    Boolean(filtros.soloPorEvaluar);

  useEffect(() => {
    const termino = busquedaDebounceada.trim();
    if (termino === (filtros.search ?? '')) {
      return;
    }
    const siguientes = new URLSearchParams(parametros);
    if (termino) {
      siguientes.set('search', termino);
    } else {
      siguientes.delete('search');
    }
    siguientes.delete('page');
    setParametros(siguientes);
  }, [busquedaDebounceada, filtros.search, parametros, setParametros]);

  function actualizarParametros(actualizar: (siguientes: URLSearchParams) => void): void {
    const siguientes = new URLSearchParams(parametros);
    actualizar(siguientes);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function cambiarGrupo(grupo: GrupoEstadoPeticion): void {
    actualizarParametros((siguientes) => {
      siguientes.delete('estado');
      if (grupo === 'TODAS') {
        siguientes.delete('grupoEstado');
      } else {
        siguientes.set('grupoEstado', grupo);
      }
    });
  }

  function manejarTeclasGrupo(evento: KeyboardEvent<HTMLButtonElement>): void {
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
    const grupo = GRUPOS_RAPIDOS.find(
      (opcion) => opcion.etiqueta === siguiente?.textContent?.trim(),
    );
    if (grupo) {
      cambiarGrupo(grupo.valor);
    }
  }

  function limpiarFiltros(): void {
    setBusqueda('');
    setParametros(new URLSearchParams());
  }

  function abrirDetalle(folio: string): void {
    navegar(`/peticiones/${encodeURIComponent(folio)}`);
  }

  function activarFila(evento: KeyboardEvent<HTMLTableRowElement>, folio: string): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      abrirDetalle(folio);
    }
  }

  function cambiarPagina(pagina: number): void {
    const siguientes = new URLSearchParams(parametros);
    if (pagina > 0) {
      siguientes.set('page', String(pagina));
    } else {
      siguientes.delete('page');
    }
    setParametros(siguientes);
  }

  function cambiarTamano(tamano: number): void {
    const siguientes = new URLSearchParams(parametros);
    siguientes.set('size', String(tamano));
    siguientes.delete('page');
    setParametros(siguientes);
  }

  const peticiones = consultaPeticiones.data?.content ?? [];
  const sinPeticiones = consultaPeticiones.data?.totalElements === 0;

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Mis peticiones"
        descripcion="Consulta el estado de las peticiones que has registrado."
        acciones={
          <Button asChild>
            <Link to="/peticiones/nueva">Nueva petición</Link>
          </Button>
        }
      />

      <div className="space-y-4">
        <div className="space-y-2 rounded-lg border border-border bg-card p-4">
          <span className="text-sm font-medium">Accesos rápidos por estado</span>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Grupo de estados">
            {GRUPOS_RAPIDOS.map((grupo) => (
              <Button
                key={grupo.valor}
                type="button"
                role="tab"
                aria-selected={grupoActivo === grupo.valor}
                tabIndex={grupoActivo === grupo.valor ? 0 : -1}
                variant={grupoActivo === grupo.valor ? 'default' : 'outline'}
                onClick={() => cambiarGrupo(grupo.valor)}
                onKeyDown={manejarTeclasGrupo}
              >
                {grupo.etiqueta}
              </Button>
            ))}
          </div>
        </div>

        <BarraFiltros
          busqueda={{
            valor: busqueda,
            onChange: setBusqueda,
            placeholder: 'Buscar por folio o asunto',
          }}
          filtrosActivos={[
            ...(filtros.search
              ? [
                  {
                    clave: 'search',
                    etiqueta: 'Búsqueda',
                    valor: filtros.search,
                    onQuitar: () => {
                      setBusqueda('');
                      actualizarParametros((siguientes) => siguientes.delete('search'));
                    },
                  },
                ]
              : []),
            ...(filtros.estado
              ? [
                  {
                    clave: 'estado',
                    etiqueta: 'Estado',
                    valor: nombreEstado(filtros.estado),
                    onQuitar: () =>
                      actualizarParametros((siguientes) => {
                        siguientes.delete('estado');
                        siguientes.delete('grupoEstado');
                      }),
                  },
                ]
              : grupoActivo !== 'TODAS'
                ? [
                    {
                      clave: 'grupoEstado',
                      etiqueta: 'Estado',
                      valor:
                        GRUPOS_RAPIDOS.find((grupo) => grupo.valor === grupoActivo)?.etiqueta ??
                        grupoActivo,
                      onQuitar: () =>
                        actualizarParametros((siguientes) => siguientes.delete('grupoEstado')),
                    },
                  ]
                : []),
            ...(filtros.areaId
              ? [
                  {
                    clave: 'areaId',
                    etiqueta: 'Área',
                    valor:
                      consultaAreas.data?.find((area) => area.id === filtros.areaId)?.nombre ??
                      `Área ${filtros.areaId}`,
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('areaId')),
                  },
                ]
              : []),
            ...(filtros.prioridadId
              ? [
                  {
                    clave: 'prioridadId',
                    etiqueta: 'Prioridad',
                    valor:
                      consultaPrioridades.data?.find(
                        (prioridad) => prioridad.id === filtros.prioridadId,
                      )?.nombre ?? `Prioridad ${filtros.prioridadId}`,
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('prioridadId')),
                  },
                ]
              : []),
            ...(desdeCampo
              ? [
                  {
                    clave: 'desde',
                    etiqueta: 'Desde',
                    valor: formatearFechaCorta(desdeCampo),
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('desde')),
                  },
                ]
              : []),
            ...(hastaCampo
              ? [
                  {
                    clave: 'hasta',
                    etiqueta: 'Hasta',
                    valor: formatearFechaCorta(hastaCampo),
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('hasta')),
                  },
                ]
              : []),
            ...(filtros.soloVencidas
              ? [
                  {
                    clave: 'soloVencidas',
                    etiqueta: 'Vencimiento',
                    valor: 'Solo vencidas',
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('soloVencidas')),
                  },
                ]
              : []),
            ...(filtros.soloPorEvaluar
              ? [
                  {
                    clave: 'soloPorEvaluar',
                    etiqueta: 'Evaluación',
                    valor: 'Pendiente de evaluar',
                    onQuitar: () =>
                      actualizarParametros((siguientes) => siguientes.delete('soloPorEvaluar')),
                  },
                ]
              : []),
          ]}
          onLimpiar={limpiarFiltros}
        >
          <>
            <div className="space-y-2">
              <Label htmlFor="filtro-estado-peticiones">Estado</Label>
              <Select
                value={filtros.estado ?? 'TODOS'}
                onValueChange={(valor) =>
                  actualizarParametros((siguientes) => {
                    if (valor === 'TODOS') {
                      siguientes.delete('estado');
                    } else {
                      siguientes.set('estado', valor);
                    }
                    siguientes.delete('grupoEstado');
                  })
                }
              >
                <SelectTrigger id="filtro-estado-peticiones">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos los estados</SelectItem>
                  {ESTADOS.map((estado) => (
                    <SelectItem key={estado} value={estado}>
                      {nombreEstado(estado)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filtro-area-peticiones">Área</Label>
              <SelectorArea
                id="filtro-area-peticiones"
                value={filtros.areaId ?? null}
                onChange={(areaId) =>
                  actualizarParametros((siguientes) => {
                    if (areaId === null) {
                      siguientes.delete('areaId');
                    } else {
                      siguientes.set('areaId', String(areaId));
                    }
                  })
                }
                soloActivas
                incluirTodas
              />
              {consultaAreas.isError ? (
                <p className="text-xs text-destructive" role="alert">
                  {normalizarError(consultaAreas.error).mensaje}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="filtro-prioridad-peticiones">Prioridad</Label>
              <Select
                value={filtros.prioridadId ? String(filtros.prioridadId) : 'TODAS'}
                onValueChange={(valor) =>
                  actualizarParametros((siguientes) => {
                    if (valor === 'TODAS') {
                      siguientes.delete('prioridadId');
                    } else {
                      siguientes.set('prioridadId', valor);
                    }
                  })
                }
                disabled={consultaPrioridades.isPending || consultaPrioridades.isError}
              >
                <SelectTrigger id="filtro-prioridad-peticiones">
                  <SelectValue placeholder="Todas las prioridades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODAS">Todas las prioridades</SelectItem>
                  {(consultaPrioridades.data ?? []).map((prioridad) => (
                    <SelectItem key={prioridad.id} value={String(prioridad.id)}>
                      {prioridad.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {consultaPrioridades.isError ? (
                <p className="text-xs text-destructive" role="alert">
                  {normalizarError(consultaPrioridades.error).mensaje}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="filtro-desde-peticiones">Desde</Label>
              <SelectorFecha
                id="filtro-desde-peticiones"
                value={desdeFecha}
                placeholder="Desde"
                deshabilitarDespuesDe={maximoPeriodo}
                onChange={(fecha) =>
                  actualizarParametros((siguientes) => {
                    if (fecha) {
                      siguientes.set('desde', fechaAAaaaMmDd(fecha));
                    } else {
                      siguientes.delete('desde');
                    }
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="filtro-hasta-peticiones">Hasta</Label>
              <SelectorFecha
                id="filtro-hasta-peticiones"
                value={hastaFecha}
                placeholder="Hasta"
                deshabilitarAntesDe={desdeFecha}
                deshabilitarDespuesDe={hoy}
                onChange={(fecha) =>
                  actualizarParametros((siguientes) => {
                    if (fecha) {
                      siguientes.set('hasta', fechaAAaaaMmDd(fecha));
                    } else {
                      siguientes.delete('hasta');
                    }
                  })
                }
              />
            </div>
            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-3">
              <Switch
                id="filtro-solo-vencidas"
                checked={filtros.soloVencidas ?? false}
                onCheckedChange={(activo) =>
                  actualizarParametros((siguientes) => {
                    if (activo) {
                      siguientes.set('soloVencidas', 'true');
                    } else {
                      siguientes.delete('soloVencidas');
                    }
                  })
                }
              />
              <Label htmlFor="filtro-solo-vencidas">Solo vencidas</Label>
            </div>
          </>
        </BarraFiltros>
      </div>

      {consultaPeticiones.isPending ? (
        <div className="rounded-lg border border-border p-8 text-center" role="status">
          Cargando tus peticiones...
        </div>
      ) : consultaPeticiones.isError ? (
        <div className="space-y-3 rounded-lg border border-border p-6 text-center" role="alert">
          <p className="text-sm text-destructive">
            {normalizarError(consultaPeticiones.error).mensaje}
          </p>
          <Button type="button" variant="outline" onClick={() => void consultaPeticiones.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : sinPeticiones && !filtrosActivos ? (
        <div className="space-y-3 rounded-lg border border-dashed border-border p-8 text-center">
          <p className="font-medium">Aún no has registrado peticiones</p>
          <Button asChild>
            <Link to="/peticiones/nueva">Registrar mi primera petición</Link>
          </Button>
        </div>
      ) : sinPeticiones ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Ninguna petición coincide con los filtros
        </p>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Folio</TableHead>
                  <TableHead>Asunto</TableHead>
                  <TableHead>Área / Tipo</TableHead>
                  <TableHead className="whitespace-nowrap">Prioridad</TableHead>
                  <TableHead className="whitespace-nowrap">Estado</TableHead>
                  <TableHead className="whitespace-nowrap">Vencimiento</TableHead>
                  <TableHead className="whitespace-nowrap">Última actualización</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {peticiones.map((peticion) => filaPeticion(peticion, abrirDetalle, activarFila))}
              </TableBody>
            </Table>
            <div className="border-t border-border px-4 py-3">
              <PaginacionTabla
                pagina={consultaPeticiones.data?.page ?? filtros.page}
                tamano={consultaPeticiones.data?.size ?? filtros.size}
                totalElementos={consultaPeticiones.data?.totalElements ?? 0}
                totalPaginas={consultaPeticiones.data?.totalPages ?? 0}
                onCambiarPagina={cambiarPagina}
                onCambiarTamano={cambiarTamano}
              />
            </div>
          </div>
          <ul className="space-y-3 md:hidden">
            {peticiones.map((peticion) => (
              <li key={peticion.folio} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/peticiones/${encodeURIComponent(peticion.folio)}`}
                    className="font-mono text-xs font-medium underline-offset-4 hover:underline"
                  >
                    {peticion.folio}
                  </Link>
                  <InsigniaEstadoPeticion estado={peticion.estado} />
                </div>
                <p className="mt-2 truncate font-medium" title={peticion.asunto}>
                  {peticion.asunto}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {peticion.area.nombre} · {peticion.tipoIncidencia.nombre}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <InsigniaPrioridad prioridad={peticion.prioridad} />
                  <IndicadorVencimiento
                    fechaCreacion={peticion.fechaCreacion}
                    fechaVencimiento={peticion.fechaVencimiento}
                    estado={peticion.estado}
                    tiempoObjetivoMinutos={peticion.prioridad.tiempoObjetivoMinutos}
                  />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Actualizada {formatearFechaHora(peticion.fechaActualizacion)}
                </p>
              </li>
            ))}
          </ul>
          <div className="md:hidden">
            <PaginacionTabla
              pagina={consultaPeticiones.data?.page ?? filtros.page}
              tamano={consultaPeticiones.data?.size ?? filtros.size}
              totalElementos={consultaPeticiones.data?.totalElements ?? 0}
              totalPaginas={consultaPeticiones.data?.totalPages ?? 0}
              onCambiarPagina={cambiarPagina}
              onCambiarTamano={cambiarTamano}
            />
          </div>
        </>
      )}
    </section>
  );
}
