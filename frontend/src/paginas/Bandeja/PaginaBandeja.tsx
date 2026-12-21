// Bandeja operativa con filtros compartidos, lista paginada y vista por estados.
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { useSearchParams, Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Columns3, Inbox, List } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { Switch } from '@/componentes/ui/switch';
import { ToggleGroup } from '@/componentes/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { EstadoVacio } from '@/componentes/comunes/EstadoVacio';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { SelectorRangoFechas } from '@/componentes/comunes/SelectorRangoFechas';
import { AccionesPeticionDiferidas } from '@/componentes/peticiones/AccionesPeticionDiferidas';
import { ColumnaEstadoBandeja } from '@/componentes/peticiones/ColumnaEstadoBandeja';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import { TarjetaPeticionBandeja } from '@/componentes/peticiones/TarjetaPeticionBandeja';
import { claves } from '@/configuracion/clavesConsulta';
import { ESTADOS_PETICION, ORDEN_ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import { useBandejaArea } from '@/ganchos/peticiones/useBandejaArea';
import { useConteoEstadosBandeja } from '@/ganchos/peticiones/useConteoEstadosBandeja';
import { usePersonalArea } from '@/ganchos/peticiones/usePersonalArea';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { useDebounce } from '@/ganchos/useDebounce';
import { listarActivas as listarPrioridadesActivas } from '@/servicios/catalogos/prioridadesServicio';
import { listarActivosPorArea } from '@/servicios/catalogos/tiposIncidenciaServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import { aaaaMmDdAFecha, fechaAAaaaMmDd } from '@/utilidades/fechas';
import type {
  EstadoPeticion,
  FiltrosBandeja,
  FiltrosConteoEstadosBandeja,
} from '@/tipos/peticiones';
import { formatearFolio } from '@/utilidades/folios';
import { nombreCortoPersona } from '@/utilidades/usuario';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';
import type { DateRange } from 'react-day-picker';

const esquemaPagina = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
const esquemaTamano = z.enum(['10', '20', '50']).transform(Number);
const esquemaEntero = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive());
const esquemaBusqueda = z.string().trim().min(1).max(120);
const esquemaEstado = z.enum(ORDEN_ESTADOS_PETICION as [EstadoPeticion, ...EstadoPeticion[]]);
const esquemaFecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((valor) => aaaaMmDdAFecha(valor) !== undefined);
const esquemaOrden = z.enum(['VENCIMIENTO_ASC', 'CREACION_DESC', 'PRIORIDAD_DESC']);
const esquemaVista = z.enum(['lista', 'estados']);
const esquemaResponsableEspecial = z.enum(['TODOS', 'SIN_ASIGNAR', 'MIOS']);

interface FiltrosUrl {
  page: number;
  size: number;
  vista: 'lista' | 'estados';
  search?: string;
  estado?: EstadoPeticion;
  areaId?: number;
  tipoIncidenciaId?: number;
  prioridadId?: number;
  responsable?: 'TODOS' | 'SIN_ASIGNAR' | 'MIOS' | number;
  desde?: string;
  hasta?: string;
  soloVencidas?: boolean;
  soloAlertasVencimiento?: boolean;
  orden?: FiltrosBandeja['orden'];
}

function leerFiltros(parametros: URLSearchParams): FiltrosUrl {
  const pagina = esquemaPagina.safeParse(parametros.get('page'));
  const tamano = esquemaTamano.safeParse(parametros.get('size'));
  const vista = esquemaVista.safeParse(parametros.get('vista'));
  const busqueda = esquemaBusqueda.safeParse(parametros.get('search'));
  const estado = esquemaEstado.safeParse(parametros.get('estado'));
  const area = esquemaEntero.safeParse(parametros.get('areaId'));
  const tipo = esquemaEntero.safeParse(parametros.get('tipoIncidenciaId'));
  const prioridad = esquemaEntero.safeParse(parametros.get('prioridadId'));
  const responsableCrudo = parametros.get('responsable');
  const responsableEspecial = esquemaResponsableEspecial.safeParse(responsableCrudo);
  const responsableId = esquemaEntero.safeParse(responsableCrudo);
  const desdeLeido = esquemaFecha.safeParse(parametros.get('desde'));
  const hastaLeido = esquemaFecha.safeParse(parametros.get('hasta'));
  const rangoValido =
    !(desdeLeido.success && hastaLeido.success) || desdeLeido.data <= hastaLeido.data;
  const desde = rangoValido && desdeLeido.success ? desdeLeido.data : undefined;
  const hasta = rangoValido && hastaLeido.success ? hastaLeido.data : undefined;
  const orden = esquemaOrden.safeParse(parametros.get('orden'));

  return {
    page: pagina.success ? pagina.data : 0,
    size: tamano.success ? tamano.data : 10,
    vista: vista.success ? vista.data : 'lista',
    ...(busqueda.success ? { search: busqueda.data } : {}),
    ...(estado.success ? { estado: estado.data } : {}),
    ...(area.success ? { areaId: area.data } : {}),
    ...(tipo.success ? { tipoIncidenciaId: tipo.data } : {}),
    ...(prioridad.success ? { prioridadId: prioridad.data } : {}),
    ...(responsableEspecial.success
      ? { responsable: responsableEspecial.data }
      : responsableId.success
        ? { responsable: responsableId.data }
        : {}),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
    ...(parametros.get('soloVencidas') === 'true' ? { soloVencidas: true } : {}),
    ...(parametros.get('soloAlertasVencimiento') === 'true'
      ? { soloAlertasVencimiento: true }
      : {}),
    ...(orden.success ? { orden: orden.data } : {}),
  };
}

function sinPaginacionNiEstado(filtros: FiltrosBandeja): FiltrosConteoEstadosBandeja {
  return {
    ...(filtros.search ? { search: filtros.search } : {}),
    ...(filtros.areaId ? { areaId: filtros.areaId } : {}),
    ...(filtros.tipoIncidenciaId ? { tipoIncidenciaId: filtros.tipoIncidenciaId } : {}),
    ...(filtros.prioridadId ? { prioridadId: filtros.prioridadId } : {}),
    ...(filtros.responsable ? { responsable: filtros.responsable } : {}),
    ...(filtros.desde ? { desde: filtros.desde } : {}),
    ...(filtros.hasta ? { hasta: filtros.hasta } : {}),
    ...(filtros.soloVencidas ? { soloVencidas: true } : {}),
    ...(filtros.soloAlertasVencimiento ? { soloAlertasVencimiento: true } : {}),
    ...(filtros.orden ? { orden: filtros.orden } : {}),
  };
}

function cantidadFiltrosActivos(filtros: FiltrosUrl): number {
  return [
    filtros.search,
    filtros.areaId,
    filtros.tipoIncidenciaId,
    filtros.prioridadId,
    filtros.responsable && filtros.responsable !== 'TODOS',
    filtros.desde,
    filtros.hasta,
    filtros.soloVencidas,
    filtros.soloAlertasVencimiento,
    filtros.orden,
  ].filter(Boolean).length;
}

function moverPestanaConTeclado(
  evento: KeyboardEvent<HTMLButtonElement>,
  valores: string[],
  seleccionar: (valor: string) => void,
): void {
  const indiceActual = valores.indexOf(evento.currentTarget.dataset.valor ?? '');
  const indiceSiguiente =
    evento.key === 'Home'
      ? 0
      : evento.key === 'End'
        ? valores.length - 1
        : evento.key === 'ArrowRight'
          ? (indiceActual + 1) % valores.length
          : evento.key === 'ArrowLeft'
            ? (indiceActual - 1 + valores.length) % valores.length
            : -1;
  if (indiceSiguiente < 0) return;
  evento.preventDefault();
  const pestañas = Array.from(
    evento.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
  );
  pestañas[indiceSiguiente]?.focus();
  seleccionar(valores[indiceSiguiente]);
}

function fechaAValor(valor: string | undefined): Date | undefined {
  return valor ? aaaaMmDdAFecha(valor) : undefined;
}

export function PaginaBandeja() {
  const { usuario } = useAutenticacion();
  const [parametros, setParametros] = useSearchParams();
  const filtrosUrl = useMemo(() => leerFiltros(parametros), [parametros]);
  const puedeElegirArea = usuario?.rol.alcanceGlobal ?? false;
  const filtros: FiltrosBandeja = {
    ...filtrosUrl,
    ...(puedeElegirArea ? {} : usuario?.area ? { areaId: usuario.area.id } : {}),
  };
  const [borradorBusqueda, setBorradorBusqueda] = useState({
    valor: filtrosUrl.search ?? '',
    valorUrl: filtrosUrl.search ?? '',
  });
  const busquedaUrl = filtrosUrl.search ?? '';
  const busqueda = borradorBusqueda.valorUrl === busquedaUrl ? borradorBusqueda.valor : busquedaUrl;
  const busquedaDebounceada = useDebounce(busqueda, 300);
  const consulta = useBandejaArea(filtros);
  const filtrosConteo = sinPaginacionNiEstado(filtros);
  const consultaEstados = useConteoEstadosBandeja(filtrosConteo);
  const consultaPersonal = usePersonalArea(filtros.areaId);
  const consultaPrioridades = useQuery({
    queryKey: claves.catalogos.prioridades(),
    queryFn: listarPrioridadesActivas,
    staleTime: 5 * 60_000,
  });
  const consultaTipos = useQuery({
    queryKey: claves.catalogos.tiposIncidenciaPorArea(filtros.areaId ?? 0),
    queryFn: () => listarActivosPorArea(filtros.areaId ?? 0),
    enabled: filtros.areaId !== undefined,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const texto = busquedaDebounceada.trim();
    if (texto === (parametros.get('search') ?? '')) {
      return;
    }
    const siguientes = new URLSearchParams(parametros);
    if (texto) siguientes.set('search', texto);
    else siguientes.delete('search');
    siguientes.delete('page');
    setParametros(siguientes, { replace: true });
  }, [busquedaDebounceada, parametros, setParametros]);

  useEffect(() => {
    if (
      filtros.page > 0 &&
      consulta.data &&
      consulta.data.content.length === 0 &&
      !consulta.isPlaceholderData
    ) {
      const siguientes = new URLSearchParams(parametros);
      siguientes.set('page', String(filtros.page - 1));
      setParametros(siguientes, { replace: true });
    }
  }, [consulta.data, consulta.isPlaceholderData, filtros.page, parametros, setParametros]);

  function actualizarFiltro(clave: string, valor: string): void {
    const siguientes = new URLSearchParams(parametros);
    if (valor && valor !== 'TODAS' && valor !== 'TODOS') siguientes.set(clave, valor);
    else siguientes.delete(clave);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function cambiarPagina(pagina: number): void {
    const siguientes = new URLSearchParams(parametros);
    siguientes.set('page', String(pagina));
    setParametros(siguientes);
  }

  function cambiarTamano(tamano: number): void {
    const siguientes = new URLSearchParams(parametros);
    siguientes.set('size', String(tamano));
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function cambiarArea(areaId: number | null): void {
    const siguientes = new URLSearchParams(parametros);
    if (areaId === null) siguientes.delete('areaId');
    else siguientes.set('areaId', String(areaId));
    siguientes.delete('tipoIncidenciaId');
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function cambiarRango(rango: DateRange): void {
    const siguientes = new URLSearchParams(parametros);
    if (rango.from && rango.to) {
      siguientes.set('desde', fechaAAaaaMmDd(rango.from));
      siguientes.set('hasta', fechaAAaaaMmDd(rango.to));
    } else {
      siguientes.delete('desde');
      siguientes.delete('hasta');
    }
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function limpiarFiltros(): void {
    setBorradorBusqueda({ valor: '', valorUrl: busquedaUrl });
    const siguientes = new URLSearchParams();
    const vista = parametros.get('vista');
    if (vista === 'estados') siguientes.set('vista', vista);
    if (parametros.get('size')) siguientes.set('size', parametros.get('size') ?? '10');
    setParametros(siguientes);
  }

  function cambiarVista(vista: 'lista' | 'estados'): void {
    const siguientes = new URLSearchParams(parametros);
    if (vista === 'lista') siguientes.delete('vista');
    else siguientes.set('vista', vista);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  const valorResponsable =
    filtrosUrl.responsable === undefined ? 'TODOS' : String(filtrosUrl.responsable);
  const rangoFechas: DateRange = {
    from: fechaAValor(filtrosUrl.desde),
    to: fechaAValor(filtrosUrl.hasta),
  };
  const filtrosControles = (
    <>
      {puedeElegirArea ? (
        <div className="space-y-2">
          <Label htmlFor="filtro-bandeja-area">Área</Label>
          <SelectorArea
            id="filtro-bandeja-area"
            value={filtrosUrl.areaId ?? null}
            onChange={cambiarArea}
            soloActivas
            incluirTodas
          />
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="filtro-bandeja-tipo">Tipo de incidencia</Label>
        <Select
          value={filtrosUrl.tipoIncidenciaId ? String(filtrosUrl.tipoIncidenciaId) : 'TODAS'}
          onValueChange={(valor) => actualizarFiltro('tipoIncidenciaId', valor)}
          disabled={!filtros.areaId || consultaTipos.isPending}
        >
          <SelectTrigger id="filtro-bandeja-tipo">
            <SelectValue placeholder={filtros.areaId ? 'Todos los tipos' : 'Selecciona un área'} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODAS">Todos los tipos</SelectItem>
            {(consultaTipos.data ?? []).map((tipo) => (
              <SelectItem key={tipo.id} value={String(tipo.id)}>
                {tipo.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {consultaTipos.isError ? (
          <p className="text-xs text-destructive" role="alert">
            {normalizarError(consultaTipos.error).mensaje}
          </p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="filtro-bandeja-prioridad">Prioridad</Label>
        <Select
          value={filtrosUrl.prioridadId ? String(filtrosUrl.prioridadId) : 'TODAS'}
          onValueChange={(valor) => actualizarFiltro('prioridadId', valor)}
        >
          <SelectTrigger id="filtro-bandeja-prioridad">
            <SelectValue />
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
        <Label htmlFor="filtro-bandeja-responsable">Responsable</Label>
        <Select
          value={valorResponsable}
          onValueChange={(valor) => actualizarFiltro('responsable', valor)}
        >
          <SelectTrigger id="filtro-bandeja-responsable">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos</SelectItem>
            <SelectItem value="SIN_ASIGNAR">Sin asignar</SelectItem>
            <SelectItem value="MIOS">Asignadas a mí</SelectItem>
            {(consultaPersonal.data ?? []).map((persona) => (
              <SelectItem key={persona.id} value={String(persona.id)}>
                {persona.nombreCompleto}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="filtro-bandeja-fechas">Fechas de creación</Label>
        <SelectorRangoFechas
          id="filtro-bandeja-fechas"
          value={rangoFechas}
          onChange={cambiarRango}
        />
      </div>
      <div className="flex items-center gap-3 self-end pb-2">
        <Switch
          id="filtro-bandeja-vencidas"
          checked={Boolean(filtrosUrl.soloVencidas)}
          onCheckedChange={(activo) => actualizarFiltro('soloVencidas', activo ? 'true' : '')}
        />
        <Label htmlFor="filtro-bandeja-vencidas">Solo vencidas</Label>
      </div>
      <div className="flex items-center gap-3 self-end pb-2">
        <Switch
          id="filtro-bandeja-alertas-vencimiento"
          checked={Boolean(filtrosUrl.soloAlertasVencimiento)}
          onCheckedChange={(activo) =>
            actualizarFiltro('soloAlertasVencimiento', activo ? 'true' : '')
          }
        />
        <Label htmlFor="filtro-bandeja-alertas-vencimiento">Próximas a vencer y vencidas</Label>
      </div>
      <div className="space-y-2">
        <Label htmlFor="filtro-bandeja-orden">Ordenar por</Label>
        <Select
          value={filtrosUrl.orden ?? 'VENCIMIENTO_ASC'}
          onValueChange={(valor) => actualizarFiltro('orden', valor)}
        >
          <SelectTrigger id="filtro-bandeja-orden">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="VENCIMIENTO_ASC">Vencimiento próximo</SelectItem>
            <SelectItem value="CREACION_DESC">Más recientes</SelectItem>
            <SelectItem value="PRIORIDAD_DESC">Mayor prioridad</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  );

  const conteos = consultaEstados.data ?? {};
  const totalConteo = Object.values(conteos).reduce((total, cantidad) => total + cantidad, 0);

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Bandeja</h1>
          {puedeElegirArea ? (
            <SelectorArea
              id="bandeja-area"
              value={filtrosUrl.areaId ?? null}
              onChange={cambiarArea}
              soloActivas
              incluirTodas
              className="space-y-0"
              classNameTrigger="h-9 w-auto max-w-[200px] bg-card sm:max-w-none"
            />
          ) : usuario?.area ? (
            <span className="truncate text-sm text-muted-foreground">· {usuario.area.nombre}</span>
          ) : null}
        </div>
        <ToggleGroup aria-label="Vista de la bandeja">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant={filtrosUrl.vista === 'lista' ? 'secondary' : 'ghost'}
                className="h-8 w-8"
                aria-pressed={filtrosUrl.vista === 'lista'}
                onClick={() => cambiarVista('lista')}
              >
                <List className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Lista</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Lista</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant={filtrosUrl.vista === 'estados' ? 'secondary' : 'ghost'}
                className="h-8 w-8"
                aria-pressed={filtrosUrl.vista === 'estados'}
                onClick={() => cambiarVista('estados')}
              >
                <Columns3 className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Por estados</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Por estados</TooltipContent>
          </Tooltip>
        </ToggleGroup>
      </header>

      <BarraFiltros
        busqueda={{
          valor: busqueda,
          onChange: (valor) => setBorradorBusqueda({ valor, valorUrl: busquedaUrl }),
          placeholder: 'Folio, asunto, tipo o solicitante',
        }}
        filtrosActivos={[
          ...(puedeElegirArea && filtrosUrl.areaId
            ? [
                {
                  clave: 'areaId',
                  etiqueta: 'Área',
                  valor: String(filtrosUrl.areaId),
                  onQuitar: () => cambiarArea(null),
                },
              ]
            : []),
          ...(filtrosUrl.tipoIncidenciaId
            ? [
                {
                  clave: 'tipoIncidenciaId',
                  etiqueta: 'Tipo',
                  valor: String(filtrosUrl.tipoIncidenciaId),
                  onQuitar: () => actualizarFiltro('tipoIncidenciaId', ''),
                },
              ]
            : []),
          ...(filtrosUrl.prioridadId
            ? [
                {
                  clave: 'prioridadId',
                  etiqueta: 'Prioridad',
                  valor: String(filtrosUrl.prioridadId),
                  onQuitar: () => actualizarFiltro('prioridadId', ''),
                },
              ]
            : []),
          ...(filtrosUrl.responsable && filtrosUrl.responsable !== 'TODOS'
            ? [
                {
                  clave: 'responsable',
                  etiqueta: 'Responsable',
                  valor: valorResponsable,
                  onQuitar: () => actualizarFiltro('responsable', 'TODOS'),
                },
              ]
            : []),
          ...(filtrosUrl.desde
            ? [
                {
                  clave: 'desde',
                  etiqueta: 'Desde',
                  valor: filtrosUrl.desde,
                  onQuitar: () => cambiarRango({ from: undefined, to: undefined }),
                },
              ]
            : []),
          ...(filtrosUrl.hasta
            ? [
                {
                  clave: 'hasta',
                  etiqueta: 'Hasta',
                  valor: filtrosUrl.hasta,
                  onQuitar: () => cambiarRango({ from: undefined, to: undefined }),
                },
              ]
            : []),
          ...(filtrosUrl.soloVencidas
            ? [
                {
                  clave: 'soloVencidas',
                  etiqueta: 'Vencimiento',
                  valor: 'Solo vencidas',
                  onQuitar: () => actualizarFiltro('soloVencidas', ''),
                },
              ]
            : []),
          ...(filtrosUrl.soloAlertasVencimiento
            ? [
                {
                  clave: 'soloAlertasVencimiento',
                  etiqueta: 'Vencimiento',
                  valor: 'Próximas a vencer y vencidas',
                  onQuitar: () => actualizarFiltro('soloAlertasVencimiento', ''),
                },
              ]
            : []),
          ...(filtrosUrl.orden && filtrosUrl.orden !== 'VENCIMIENTO_ASC'
            ? [
                {
                  clave: 'orden',
                  etiqueta: 'Orden',
                  valor: filtrosUrl.orden,
                  onQuitar: () => actualizarFiltro('orden', 'VENCIMIENTO_ASC'),
                },
              ]
            : []),
        ]}
        onLimpiar={limpiarFiltros}
      >
        {filtrosControles}
      </BarraFiltros>

      {filtrosUrl.vista === 'lista' ? (
        <div
          className="flex flex-wrap border-b border-border"
          role="tablist"
          aria-label="Filtrar por estado"
        >
          {[
            { estado: undefined, etiqueta: 'Todas' },
            ...ORDEN_ESTADOS_PETICION.map((estado) => ({
              estado,
              etiqueta: ESTADOS_PETICION[estado].etiqueta,
            })),
          ].map(({ estado, etiqueta }) => {
            const activo = filtrosUrl.estado === estado;
            const conteo = estado ? (conteos[estado] ?? 0) : totalConteo;
            return (
              <button
                key={estado ?? 'TODAS'}
                type="button"
                role="tab"
                aria-selected={activo}
                tabIndex={activo ? 0 : -1}
                data-valor={estado ?? ''}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  activo
                    ? 'border-primary font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => actualizarFiltro('estado', estado ?? 'TODAS')}
                onKeyDown={(evento) =>
                  moverPestanaConTeclado(evento, ['', ...ORDEN_ESTADOS_PETICION], (valor) =>
                    actualizarFiltro('estado', valor || 'TODAS'),
                  )
                }
              >
                {etiqueta}
                <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{conteo}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {filtrosUrl.vista === 'estados' ? (
        <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-6">
          {ORDEN_ESTADOS_PETICION.map((estado) => (
            <ColumnaEstadoBandeja
              key={estado}
              estado={estado}
              filtros={filtrosConteo}
              conteo={conteos[estado] ?? 0}
            />
          ))}
        </div>
      ) : consulta.isPending ? (
        <div
          className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground"
          role="status"
        >
          Cargando peticiones del área...
        </div>
      ) : consulta.isError ? (
        <section className="space-y-3 rounded-lg border border-border p-6 text-center" role="alert">
          <h2 className="font-semibold">No fue posible cargar la bandeja</h2>
          <p className="text-sm text-destructive">{normalizarError(consulta.error).mensaje}</p>
          <Button variant="outline" onClick={() => void consulta.refetch()}>
            Reintentar
          </Button>
        </section>
      ) : consulta.data.content.length === 0 ? (
        <EstadoVacio
          icono={Inbox}
          titulo={
            cantidadFiltrosActivos(filtrosUrl)
              ? 'No hay resultados'
              : 'No hay peticiones en tu bandeja'
          }
          descripcion={
            cantidadFiltrosActivos(filtrosUrl)
              ? 'Prueba con otros filtros.'
              : 'Las peticiones dirigidas a tu área aparecerán aquí.'
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Folio</TableHead>
                  <TableHead>Asunto</TableHead>
                  <TableHead>Solicitante</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead className="whitespace-nowrap">Prioridad</TableHead>
                  <TableHead className="sticky right-0 z-10 bg-muted text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {consulta.data.content.map((peticion) => (
                  <TableRow key={peticion.folio}>
                    <TableCell className="whitespace-nowrap py-2.5 font-mono text-xs">
                      <Link
                        to={`/peticiones/${encodeURIComponent(peticion.folio)}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {formatearFolio(peticion.numero)}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-64 py-2.5">
                      <p className="truncate font-medium" title={peticion.asunto}>
                        {peticion.asunto}
                      </p>
                    </TableCell>
                    <TableCell
                      className="max-w-44 truncate py-2.5"
                      title={peticion.solicitante.nombreCompleto}
                    >
                      {nombreCortoPersona(peticion.solicitante)}
                    </TableCell>
                    <TableCell className="py-2.5">
                      {peticion.responsable ? (
                        <EnlacePerfil persona={peticion.responsable} />
                      ) : (
                        <span className="italic text-muted-foreground">Sin asignar</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap py-2.5">
                      <InsigniaPrioridad prioridad={peticion.prioridad} />
                    </TableCell>
                    <TableCell className="sticky right-0 z-[1] bg-card py-2.5 text-right group-hover:bg-muted/50">
                      <AccionesPeticionDiferidas peticion={peticion} compacto />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t border-border px-4 py-3">
              <PaginacionTabla
                pagina={filtros.page}
                tamano={filtros.size}
                totalElementos={consulta.data.totalElements}
                totalPaginas={consulta.data.totalPages}
                onCambiarPagina={cambiarPagina}
                onCambiarTamano={cambiarTamano}
              />
            </div>
          </div>
          <div className="space-y-3 md:hidden">
            {consulta.data.content.map((peticion) => (
              <TarjetaPeticionBandeja key={peticion.folio} peticion={peticion} />
            ))}
            <PaginacionTabla
              pagina={filtros.page}
              tamano={filtros.size}
              totalElementos={consulta.data.totalElements}
              totalPaginas={consulta.data.totalPages}
              onCambiarPagina={cambiarPagina}
              onCambiarTamano={cambiarTamano}
            />
          </div>
        </>
      )}
      {consultaPersonal.isError ? (
        <p className="text-sm text-destructive" role="alert">
          No fue posible cargar el personal del área:{' '}
          {normalizarError(consultaPersonal.error).mensaje}
        </p>
      ) : null}
      {consulta.isFetching && !consulta.isPending ? (
        <p className="sr-only" role="status">
          Actualizando resultados...
        </p>
      ) : null}
    </section>
  );
}
