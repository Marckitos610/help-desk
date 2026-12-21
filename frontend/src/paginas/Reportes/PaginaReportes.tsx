// Panel de indicadores, tendencias y exportaciones del módulo de reportes.
import { lazy, Suspense, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  startOfMonth,
} from 'date-fns';
import { AlertCircle, Download, Printer } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import {
  ResumenIndicadores,
  type IndicadorResumen,
} from '@/componentes/comunes/ResumenIndicadores';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { SelectorRangoFechas } from '@/componentes/comunes/SelectorRangoFechas';
import { Link } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';
import { Input } from '@/componentes/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { Skeleton } from '@/componentes/ui/skeleton';
import { claves } from '@/configuracion/clavesConsulta';
import { useCargaResponsablesReporte } from '@/ganchos/reportes/useCargaResponsablesReporte';
import { useFrecuentesReporte } from '@/ganchos/reportes/useFrecuentesReporte';
import { useResumenReporte } from '@/ganchos/reportes/useResumenReporte';
import { useSatisfaccionReporte } from '@/ganchos/reportes/useSatisfaccionReporte';
import { useSerieReporte } from '@/ganchos/reportes/useSerieReporte';
import { usePersonalArea } from '@/ganchos/peticiones/usePersonalArea';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { listarActivas as listarPrioridadesActivas } from '@/servicios/catalogos/prioridadesServicio';
import { listarActivosPorArea } from '@/servicios/catalogos/tiposIncidenciaServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import { exportar } from '@/servicios/reportes/reportesServicio';
import { descargarBlob } from '@/utilidades/descargas';
import { nombreCortoPersona } from '@/utilidades/usuario';
import { aaaaMmDdAFecha, fechaAAaaaMmDd } from '@/utilidades/fechas';
import type {
  AgrupacionReporte,
  CargaResponsableReporte,
  FiltrosReportes,
  FormatoReporte,
  SeccionReporte,
} from '@/tipos/reportes';
import type { TipoIncidenciaCatalogo, PrioridadCatalogo } from '@/tipos/catalogos';
import type { ResponsablePeticion } from '@/tipos/peticiones';

const GraficaTendenciaDiferida = lazy(async () => {
  const { GraficaTendencia } = await import('@/componentes/reportes/GraficasReportes');
  return { default: GraficaTendencia };
});
const GraficasFrecuentesDiferidas = lazy(async () => {
  const { GraficasFrecuentes } = await import('@/componentes/reportes/GraficasReportes');
  return { default: GraficasFrecuentes };
});
const GraficaCargaDiferida = lazy(async () => {
  const { GraficaCargaResponsables } = await import('@/componentes/reportes/GraficasReportes');
  return { default: GraficaCargaResponsables };
});
const GraficaSatisfaccionDiferida = lazy(async () => {
  const { GraficaSatisfaccion } = await import('@/componentes/reportes/GraficasReportes');
  return { default: GraficaSatisfaccion };
});

const numero = new Intl.NumberFormat('es-MX');
const porcentaje = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
});
const calificacion = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const esquemaFechaUrl = z.string().refine((valor) => aaaaMmDdAFecha(valor) !== undefined);
const esquemaIdUrl = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .optional();
const esquemaFiltrosUrl = z
  .object({
    desde: esquemaFechaUrl,
    hasta: esquemaFechaUrl,
    areaId: esquemaIdUrl,
    tipoIncidenciaId: esquemaIdUrl,
    responsableId: esquemaIdUrl,
    prioridadId: esquemaIdUrl,
  })
  .superRefine((filtros, contexto) => {
    const desde = aaaaMmDdAFecha(filtros.desde);
    const hasta = aaaaMmDdAFecha(filtros.hasta);
    if (!desde || !hasta) {
      return;
    }
    if (desde > hasta) {
      contexto.addIssue({
        code: 'custom',
        path: ['hasta'],
        message: 'La fecha final debe ser igual o posterior a la fecha inicial.',
      });
    } else if (hasta > addMonths(desde, 12)) {
      contexto.addIssue({
        code: 'custom',
        path: ['hasta'],
        message: 'El periodo no puede superar 12 meses.',
      });
    }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (hasta > hoy) {
      contexto.addIssue({
        code: 'custom',
        path: ['hasta'],
        message: 'El periodo no puede incluir fechas futuras.',
      });
    }
  });

type PestanaReporte = 'tendencia' | 'frecuentes' | 'carga' | 'satisfaccion';

const PESTANAS: { id: PestanaReporte; etiqueta: string }[] = [
  { id: 'tendencia', etiqueta: 'Tendencia' },
  { id: 'frecuentes', etiqueta: 'Incidencias frecuentes' },
  { id: 'carga', etiqueta: 'Carga por responsable' },
  { id: 'satisfaccion', etiqueta: 'Satisfacción' },
];

function obtenerFiltrosPredeterminados(areaId?: number): FiltrosReportes {
  const hoy = new Date();
  return {
    desde: fechaAAaaaMmDd(startOfMonth(hoy)),
    hasta: fechaAAaaaMmDd(hoy),
    ...(areaId ? { areaId } : {}),
  };
}

function leerFiltrosUrl(parametros: URLSearchParams, areaFijaId?: number): FiltrosReportes {
  const predeterminados = obtenerFiltrosPredeterminados(areaFijaId);
  const resultado = esquemaFiltrosUrl.safeParse({
    desde: parametros.get('desde') ?? predeterminados.desde,
    hasta: parametros.get('hasta') ?? predeterminados.hasta,
    areaId: parametros.get('areaId') ?? undefined,
    tipoIncidenciaId: parametros.get('tipoIncidenciaId') ?? undefined,
    responsableId: parametros.get('responsableId') ?? undefined,
    prioridadId: parametros.get('prioridadId') ?? undefined,
  });
  if (!resultado.success) {
    return predeterminados;
  }
  return {
    ...resultado.data,
    ...(areaFijaId ? { areaId: areaFijaId } : {}),
  };
}

function serializarFiltros(filtros: FiltrosReportes): URLSearchParams {
  const parametros = new URLSearchParams();
  parametros.set('desde', filtros.desde);
  parametros.set('hasta', filtros.hasta);
  for (const clave of ['areaId', 'tipoIncidenciaId', 'responsableId', 'prioridadId'] as const) {
    const valor = filtros[clave];
    if (valor !== undefined) {
      parametros.set(clave, String(valor));
    }
  }
  return parametros;
}

function obtenerAgrupacionAutomatica(filtros: FiltrosReportes): AgrupacionReporte {
  const desde = aaaaMmDdAFecha(filtros.desde);
  const hasta = aaaaMmDdAFecha(filtros.hasta);
  if (!desde || !hasta) {
    return 'DIA';
  }
  const dias = differenceInCalendarDays(hasta, desde) + 1;
  if (dias <= 31) {
    return 'DIA';
  }
  return differenceInCalendarMonths(hasta, desde) <= 6 ? 'SEMANA' : 'MES';
}

function formatearDuracion(horas: number): string {
  const minutosTotales = Math.round(horas * 60);
  if (minutosTotales <= 0) {
    return 'Sin datos';
  }
  const dias = Math.floor(minutosTotales / 1440);
  const horasRestantes = Math.floor((minutosTotales % 1440) / 60);
  const minutosRestantes = minutosTotales % 60;
  if (dias > 0) {
    return `${numero.format(dias)} d ${numero.format(horasRestantes)} h`;
  }
  if (horasRestantes > 0 && minutosRestantes > 0) {
    return `${numero.format(horasRestantes)} h ${numero.format(minutosRestantes)} min`;
  }
  if (horasRestantes > 0) {
    return `${numero.format(horasRestantes)} h`;
  }
  return `${numero.format(minutosRestantes)} min`;
}

function formatearPeriodo(filtros: FiltrosReportes): string {
  const desde = aaaaMmDdAFecha(filtros.desde);
  const hasta = aaaaMmDdAFecha(filtros.hasta);
  if (!desde || !hasta) {
    return 'Periodo no disponible';
  }
  const mismoMes =
    desde.getMonth() === hasta.getMonth() && desde.getFullYear() === hasta.getFullYear();
  if (mismoMes) {
    const mesAnio = new Intl.DateTimeFormat('es-MX', {
      month: 'long',
      year: 'numeric',
    })
      .format(hasta)
      .toLocaleLowerCase('es-MX');
    return `Del ${numero.format(desde.getDate())} al ${numero.format(hasta.getDate())} de ${mesAnio}`;
  }
  const fechaCompleta = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `Del ${fechaCompleta.format(desde)} al ${fechaCompleta.format(hasta)}`;
}

function EstadoErrorSeccion({ error, onReintentar }: { error: Error; onReintentar: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AlertTitle>No se pudo cargar esta sección</AlertTitle>
          <AlertDescription>{normalizarError(error).mensaje}</AlertDescription>
        </div>
        <Button type="button" variant="outline" onClick={onReintentar}>
          Reintentar
        </Button>
      </div>
    </Alert>
  );
}

function CargandoSeccion() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

function TablaOrdenable({ datos }: { datos: CargaResponsableReporte[] }) {
  const [columna, setColumna] = useState<
    | 'responsableNombre'
    | 'areaNombre'
    | 'asignadas'
    | 'enProceso'
    | 'resueltas'
    | 'vencidas'
    | 'tiempoResolucionPromedioHoras'
  >('asignadas');
  const [direccion, setDireccion] = useState<'ascending' | 'descending'>('descending');
  const filas = useMemo(() => {
    const copia = [...(datos ?? [])];
    return copia.sort((primero, segundo) => {
      const a = primero[columna];
      const b = segundo[columna];
      const comparacion =
        typeof a === 'number' && typeof b === 'number'
          ? a - b
          : String(a).localeCompare(String(b), 'es-MX');
      return direccion === 'ascending' ? comparacion : -comparacion;
    });
  }, [columna, datos, direccion]);

  function ordenar(siguiente: typeof columna): void {
    if (siguiente === columna) {
      setDireccion((valor) => (valor === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setColumna(siguiente);
      setDireccion('descending');
    }
  }

  const encabezados: { id: typeof columna; texto: string; numerico?: boolean }[] = [
    { id: 'responsableNombre', texto: 'Responsable' },
    { id: 'areaNombre', texto: 'Área' },
    { id: 'asignadas', texto: 'Asignadas', numerico: true },
    { id: 'enProceso', texto: 'En proceso', numerico: true },
    { id: 'resueltas', texto: 'Resueltas', numerico: true },
    { id: 'vencidas', texto: 'Vencidas', numerico: true },
    { id: 'tiempoResolucionPromedioHoras', texto: 'Resolución promedio (h)', numerico: true },
  ];

  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Carga de trabajo por responsable</caption>
          <thead>
            <tr className="border-b bg-muted">
              {encabezados.map((encabezado) => (
                <th
                  key={encabezado.id}
                  scope="col"
                  aria-sort={
                    columna === encabezado.id
                      ? direccion === 'ascending'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className={
                    encabezado.numerico ? 'p-3 text-right font-medium' : 'p-3 text-left font-medium'
                  }
                >
                  <button
                    type="button"
                    className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => ordenar(encabezado.id)}
                  >
                    {encabezado.texto}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr
                key={`${fila.areaNombre}-${fila.responsableNombre}`}
                className="group border-b transition-colors last:border-0 hover:bg-muted/50"
              >
                <th scope="row" className="p-3 text-left font-normal">
                  {fila.responsableNombre}
                </th>
                <td className="p-3">{fila.areaNombre}</td>
                <td className="p-3 text-right tabular-nums">{numero.format(fila.asignadas)}</td>
                <td className="p-3 text-right tabular-nums">{numero.format(fila.enProceso)}</td>
                <td className="p-3 text-right tabular-nums">{numero.format(fila.resueltas)}</td>
                <td className="p-3 text-right tabular-nums">{numero.format(fila.vencidas)}</td>
                <td className="p-3 text-right tabular-nums">
                  {numero.format(fila.tiempoResolucionPromedioHoras)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filas.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay datos para el periodo seleccionado.</p>
      ) : null}
    </div>
  );
}

export function PaginaReportes() {
  const { usuario } = useAutenticacion();
  const [parametros, setParametros] = useSearchParams();
  const [mensajeRango, setMensajeRango] = useState('');
  const [pestana, setPestana] = useState<PestanaReporte>('tendencia');
  const [agrupacionManual, setAgrupacionManual] = useState<AgrupacionReporte | null>(null);
  const areaFijaId =
    usuario?.rol.esAreaOperativa && !usuario.rol.alcanceGlobal ? usuario.area?.id : undefined;
  const filtros = useMemo(() => leerFiltrosUrl(parametros, areaFijaId), [areaFijaId, parametros]);
  const consultaAreas = useQuery({
    queryKey: claves.catalogos.areas(),
    queryFn: listarAreasActivas,
  });
  const areaIdSeleccionada = filtros.areaId;
  const consultaTipos = useQuery<TipoIncidenciaCatalogo[]>({
    queryKey: areaIdSeleccionada
      ? claves.catalogos.tiposIncidenciaPorArea(areaIdSeleccionada)
      : claves.catalogos.tiposIncidencia(),
    queryFn: () => {
      if (areaIdSeleccionada === undefined) {
        return Promise.resolve([]);
      }
      return listarActivosPorArea(areaIdSeleccionada);
    },
    enabled: areaIdSeleccionada !== undefined,
  });
  const consultaPrioridades = useQuery<PrioridadCatalogo[]>({
    queryKey: claves.catalogos.prioridades(),
    queryFn: listarPrioridadesActivas,
  });
  const consultaPersonal = usePersonalArea(areaIdSeleccionada);
  const consultaResumen = useResumenReporte(filtros);
  const agrupacion = agrupacionManual ?? obtenerAgrupacionAutomatica(filtros);
  const consultaSerie = useSerieReporte(filtros, agrupacion);
  const consultaFrecuentes = useFrecuentesReporte(filtros);
  const consultaCarga = useCargaResponsablesReporte(filtros);
  const consultaSatisfaccion = useSatisfaccionReporte(filtros);
  const exportacion = useMutation({
    mutationFn: ({ formato, seccion }: { formato: FormatoReporte; seccion: SeccionReporte }) =>
      exportar(filtros, formato, seccion),
  });

  useEffect(() => {
    const normalizados = serializarFiltros(filtros);
    if (normalizados.toString() !== parametros.toString()) {
      setParametros(normalizados, { replace: true });
    }
  }, [filtros, parametros, setParametros]);

  if (!usuario) {
    return null;
  }

  function actualizarFiltros(siguientes: FiltrosReportes): void {
    setMensajeRango('');
    setParametros(serializarFiltros(siguientes));
  }

  function cambiarArea(areaId: number | null): void {
    actualizarFiltros({
      ...filtros,
      ...(areaId ? { areaId } : {}),
      tipoIncidenciaId: undefined,
      responsableId: undefined,
    });
  }

  function cambiarRango(rango: { from?: Date; to?: Date }): void {
    if (!rango.from || !rango.to) {
      return;
    }
    if (rango.to > addMonths(rango.from, 12)) {
      setMensajeRango('El periodo no puede superar 12 meses.');
      return;
    }
    if (rango.to > new Date(new Date().setHours(23, 59, 59, 999))) {
      setMensajeRango('El periodo no puede incluir fechas futuras.');
      return;
    }
    setAgrupacionManual(null);
    actualizarFiltros({
      ...filtros,
      desde: fechaAAaaaMmDd(rango.from),
      hasta: fechaAAaaaMmDd(rango.to),
    });
  }

  function manejarTeclasPestana(evento: KeyboardEvent<HTMLButtonElement>): void {
    const teclas = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!teclas.includes(evento.key)) {
      return;
    }
    evento.preventDefault();
    const botones = Array.from(
      evento.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    );
    const indiceActual = botones.indexOf(evento.currentTarget);
    const siguienteIndice =
      evento.key === 'Home'
        ? 0
        : evento.key === 'End'
          ? botones.length - 1
          : (indiceActual + (evento.key === 'ArrowRight' ? 1 : -1) + botones.length) %
            botones.length;
    const siguiente = botones[siguienteIndice];
    siguiente?.focus();
    const seleccion = PESTANAS.find((opcion) => opcion.id === siguiente?.dataset['pestana']);
    if (seleccion) {
      setPestana(seleccion.id);
    }
  }

  function manejarTeclasAgrupacion(evento: KeyboardEvent<HTMLButtonElement>): void {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') {
      return;
    }
    evento.preventDefault();
    const botones = Array.from(
      evento.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ??
        [],
    );
    const indiceActual = botones.indexOf(evento.currentTarget);
    const avance = evento.key === 'ArrowRight' ? 1 : -1;
    const siguiente = botones[(indiceActual + avance + botones.length) % botones.length];
    siguiente?.focus();
    const valor = siguiente?.dataset['agrupacion'];
    if (valor === 'DIA' || valor === 'SEMANA' || valor === 'MES') {
      setAgrupacionManual(valor);
    }
  }

  function manejarExportacion(formato: FormatoReporte, seccion: SeccionReporte): void {
    exportacion.mutate(
      { formato, seccion },
      {
        onSuccess: (resultado) => {
          descargarBlob(resultado.blob, resultado.nombreArchivo);
          if (resultado.aviso) {
            toast.warning(resultado.aviso);
          } else {
            toast.success('El reporte se descargó correctamente.');
          }
        },
        onError: (error) => toast.error(normalizarError(error).mensaje),
      },
    );
  }

  function limpiarFiltros(): void {
    actualizarFiltros(obtenerFiltrosPredeterminados(areaFijaId));
    setAgrupacionManual(null);
  }

  function renderizarFiltros(prefijo: string) {
    return (
      <>
        <div className="space-y-1.5">
          <label htmlFor={`${prefijo}-periodo`} className="text-sm font-medium">
            Periodo
          </label>
          <SelectorRangoFechas
            id={`${prefijo}-periodo`}
            value={{
              from: aaaaMmDdAFecha(filtros.desde),
              to: aaaaMmDdAFecha(filtros.hasta),
            }}
            onChange={cambiarRango}
          />
          {mensajeRango ? (
            <p className="text-xs text-destructive" role="alert">
              {mensajeRango}
            </p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefijo}-area`} className="text-sm font-medium">
            Área
          </label>
          {usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal && usuario.area ? (
            <Input
              id={`${prefijo}-area`}
              value={usuario.area.nombre}
              disabled
              readOnly
              aria-label="Área asignada"
            />
          ) : (
            <SelectorArea
              id={`${prefijo}-area`}
              value={filtros.areaId ?? null}
              onChange={cambiarArea}
              soloActivas
              incluirTodas
            />
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefijo}-tipo`} className="text-sm font-medium">
            Tipo de incidencia
          </label>
          <Select
            value={filtros.tipoIncidenciaId ? String(filtros.tipoIncidenciaId) : 'TODOS'}
            disabled={
              areaIdSeleccionada === undefined || consultaTipos.isPending || consultaTipos.isError
            }
            onValueChange={(valor) =>
              actualizarFiltros({
                ...filtros,
                tipoIncidenciaId: valor === 'TODOS' ? undefined : Number(valor),
              })
            }
          >
            <SelectTrigger id={`${prefijo}-tipo`} className="h-9">
              <SelectValue
                placeholder={
                  areaIdSeleccionada === undefined
                    ? 'Selecciona un área'
                    : consultaTipos.isError
                      ? 'No fue posible cargar tipos'
                      : 'Todos los tipos'
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos los tipos</SelectItem>
              {(consultaTipos.data ?? []).map((tipo) => (
                <SelectItem key={tipo.id} value={String(tipo.id)}>
                  {tipo.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefijo}-responsable`} className="text-sm font-medium">
            Responsable
          </label>
          <Select
            value={filtros.responsableId ? String(filtros.responsableId) : 'TODOS'}
            disabled={
              areaIdSeleccionada === undefined ||
              consultaPersonal.isPending ||
              consultaPersonal.isError
            }
            onValueChange={(valor) =>
              actualizarFiltros({
                ...filtros,
                responsableId: valor === 'TODOS' ? undefined : Number(valor),
              })
            }
          >
            <SelectTrigger id={`${prefijo}-responsable`} className="h-9">
              <SelectValue
                placeholder={
                  areaIdSeleccionada === undefined
                    ? 'Selecciona un área'
                    : consultaPersonal.isError
                      ? 'No fue posible cargar responsables'
                      : 'Todos los responsables'
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos los responsables</SelectItem>
              {(consultaPersonal.data ?? []).map((persona: ResponsablePeticion) => (
                <SelectItem key={persona.id} value={String(persona.id)}>
                  {nombreCortoPersona(persona)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefijo}-prioridad`} className="text-sm font-medium">
            Prioridad
          </label>
          <Select
            value={filtros.prioridadId ? String(filtros.prioridadId) : 'TODAS'}
            disabled={consultaPrioridades.isPending || consultaPrioridades.isError}
            onValueChange={(valor) =>
              actualizarFiltros({
                ...filtros,
                prioridadId: valor === 'TODAS' ? undefined : Number(valor),
              })
            }
          >
            <SelectTrigger id={`${prefijo}-prioridad`} className="h-9">
              <SelectValue
                placeholder={
                  consultaPrioridades.isError ? 'No fue posible cargar prioridades' : 'Todas'
                }
              />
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
        </div>
      </>
    );
  }

  const indicadores: IndicadorResumen[] = consultaResumen.data
    ? [
        {
          etiqueta: 'Recibidas',
          valor: numero.format(consultaResumen.data.recibidas),
          esCero: consultaResumen.data.recibidas === 0,
        },
        {
          etiqueta: 'Atendidas',
          valor: numero.format(consultaResumen.data.atendidas),
          esCero: consultaResumen.data.atendidas === 0,
        },
        {
          etiqueta: 'Pendientes',
          valor: numero.format(consultaResumen.data.pendientes),
          esCero: consultaResumen.data.pendientes === 0,
        },
        {
          etiqueta: 'Vencidas',
          valor: numero.format(consultaResumen.data.vencidas),
          esCero: consultaResumen.data.vencidas === 0,
          destructivo: consultaResumen.data.vencidas > 0,
        },
        {
          etiqueta: 'Primera respuesta promedio',
          valor: formatearDuracion(consultaResumen.data.tiempoPrimeraRespuestaPromedioHoras),
          esCero: consultaResumen.data.tiempoPrimeraRespuestaPromedioHoras <= 0,
        },
        {
          etiqueta: 'Resolución promedio',
          valor: formatearDuracion(consultaResumen.data.tiempoResolucionPromedioHoras),
          esCero: consultaResumen.data.tiempoResolucionPromedioHoras <= 0,
        },
        {
          etiqueta: 'Cumplimiento',
          valor: `${porcentaje.format(consultaResumen.data.cumplimientoPorcentaje)}%`,
          esCero: consultaResumen.data.cumplimientoPorcentaje === 0,
        },
        {
          etiqueta: 'Satisfacción',
          valor:
            consultaResumen.data.totalEvaluaciones === 0
              ? 'Sin datos'
              : `${calificacion.format(consultaResumen.data.satisfaccionPromedio)} de 5 · ${numero.format(consultaResumen.data.totalEvaluaciones)} evaluaciones`,
          esCero: consultaResumen.data.totalEvaluaciones === 0,
        },
      ]
    : [];
  const fechaGeneracion = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());
  const areaTexto =
    usuario.area?.nombre ??
    consultaAreas.data?.find((area) => area.id === filtros.areaId)?.nombre ??
    (filtros.areaId ? `Área ${numero.format(filtros.areaId)}` : 'Todas las áreas');
  const tipoTexto =
    consultaTipos.data?.find((tipo) => tipo.id === filtros.tipoIncidenciaId)?.nombre ??
    (filtros.tipoIncidenciaId
      ? `Tipo ${numero.format(filtros.tipoIncidenciaId)}`
      : 'Todos los tipos');
  const responsableEncontrado = consultaPersonal.data?.find(
    (persona) => persona.id === filtros.responsableId,
  );
  const responsableTexto = responsableEncontrado
    ? nombreCortoPersona(responsableEncontrado)
    : filtros.responsableId
      ? `Responsable ${numero.format(filtros.responsableId)}`
      : 'Todos los responsables';
  const prioridadTexto =
    consultaPrioridades.data?.find((prioridad) => prioridad.id === filtros.prioridadId)?.nombre ??
    (filtros.prioridadId
      ? `Prioridad ${numero.format(filtros.prioridadId)}`
      : 'Todas las prioridades');
  const textoFiltrosImpresion = [
    formatearPeriodo(filtros),
    areaTexto,
    tipoTexto,
    responsableTexto,
    prioridadTexto,
  ].join(' · ');
  const filtrosActivos = [
    {
      clave: 'periodo',
      etiqueta: 'Periodo',
      valor: formatearPeriodo(filtros),
      onQuitar: () => {
        const predeterminados = obtenerFiltrosPredeterminados(areaFijaId);
        actualizarFiltros({
          ...filtros,
          desde: predeterminados.desde,
          hasta: predeterminados.hasta,
        });
      },
    },
    ...(filtros.areaId !== undefined && usuario.rol.alcanceGlobal
      ? [
          {
            clave: 'areaId',
            etiqueta: 'Área',
            valor: areaTexto,
            onQuitar: () => cambiarArea(null),
          },
        ]
      : []),
    ...(filtros.tipoIncidenciaId !== undefined
      ? [
          {
            clave: 'tipoIncidenciaId',
            etiqueta: 'Tipo',
            valor: tipoTexto,
            onQuitar: () => actualizarFiltros({ ...filtros, tipoIncidenciaId: undefined }),
          },
        ]
      : []),
    ...(filtros.responsableId !== undefined
      ? [
          {
            clave: 'responsableId',
            etiqueta: 'Responsable',
            valor: responsableTexto,
            onQuitar: () => actualizarFiltros({ ...filtros, responsableId: undefined }),
          },
        ]
      : []),
    ...(filtros.prioridadId !== undefined
      ? [
          {
            clave: 'prioridadId',
            etiqueta: 'Prioridad',
            valor: prioridadTexto,
            onQuitar: () => actualizarFiltros({ ...filtros, prioridadId: undefined }),
          },
        ]
      : []),
  ];

  return (
    <section className="pagina-reportes space-y-6" aria-label="Reportes e indicadores">
      <div className="reportes-ocultar-impresion">
        <EncabezadoPagina
          titulo="Reportes e indicadores"
          descripcion="Analiza la atención de peticiones por periodo, área, tipo y responsable."
          acciones={
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" disabled={exportacion.isPending}>
                    <Download aria-hidden="true" />
                    {exportacion.isPending ? 'Exportando...' : 'Exportar'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => manejarExportacion('CSV', 'RESUMEN')}>
                    Resumen CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => manejarExportacion('CSV', 'DETALLE')}>
                    Detalle de peticiones CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => manejarExportacion('XLSX', 'DETALLE')}>
                    Detalle de peticiones Excel
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => manejarExportacion('CSV', 'CARGA')}>
                    Carga por responsable CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => manejarExportacion('CSV', 'SATISFACCION')}>
                    Satisfacción CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <Printer aria-hidden="true" />
                Imprimir
              </Button>
            </>
          }
        />
      </div>

      <div className="reportes-print-info hidden border-b border-border pb-4">
        <h1 className="text-2xl font-semibold">Reportes e indicadores</h1>
        <p className="mt-2 text-sm">Filtros aplicados: {textoFiltrosImpresion}</p>
        <p className="text-sm">Generado: {fechaGeneracion}</p>
      </div>

      <div className="space-y-2">
        <BarraFiltros
          filtrosActivos={filtrosActivos}
          onLimpiar={limpiarFiltros}
          accionesExtra={
            <p className="text-sm text-muted-foreground">
              Periodo aplicado: {formatearPeriodo(filtros)}
            </p>
          }
        >
          {renderizarFiltros('reportes')}
        </BarraFiltros>
      </div>

      {consultaResumen.isError ? (
        <EstadoErrorSeccion
          error={consultaResumen.error}
          onReintentar={() => void consultaResumen.refetch()}
        />
      ) : consultaResumen.isPending ? (
        <div
          className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
          aria-busy="true"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, indice) => (
              <div
                key={indice}
                className={`space-y-2 border-border p-4 ${indice >= 2 ? 'border-t' : ''} ${indice >= 4 ? 'lg:border-t' : 'lg:border-t-0'} ${indice % 2 === 1 ? 'border-l' : ''} ${indice % 4 === 0 ? 'lg:border-l-0' : 'lg:border-l'}`}
              >
                <Skeleton className="h-7 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <ResumenIndicadores indicadores={indicadores} etiquetaGrupo="Resumen de reportes" />
          {consultaResumen.data.recibidas === 0 &&
          consultaResumen.data.atendidas === 0 &&
          consultaResumen.data.totalEvaluaciones === 0 ? (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              No hay datos para el periodo seleccionado.
            </p>
          ) : null}
        </>
      )}

      <details className="rounded-lg border border-border p-4 text-sm">
        <summary className="w-fit cursor-pointer font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          ¿Cómo se calculan?
        </summary>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>Atendida: petición RESUELTA o CERRADA dentro del periodo.</li>
          <li>Pendiente: cualquier otro estado al final del periodo.</li>
          <li>
            Vencida: superó su fecha objetivo sin resolverse; los días hábiles los calcula backend.
          </li>
          <li>Primera respuesta: tiempo hasta el primer cambio de estado o comentario del área.</li>
        </ul>
      </details>

      <div className="reportes-ocultar-impresion overflow-x-auto">
        <div
          className="flex min-w-max gap-1 border-b border-border"
          role="tablist"
          aria-label="Secciones de reportes"
        >
          {PESTANAS.map((opcion) => (
            <button
              key={opcion.id}
              id={`tab-reportes-${opcion.id}`}
              type="button"
              role="tab"
              data-pestana={opcion.id}
              aria-selected={pestana === opcion.id}
              aria-controls={`panel-reportes-${opcion.id}`}
              tabIndex={pestana === opcion.id ? 0 : -1}
              className={`border-b-2 px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                pestana === opcion.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setPestana(opcion.id)}
              onKeyDown={manejarTeclasPestana}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      </div>

      <div
        id={`panel-reportes-${pestana}`}
        role="tabpanel"
        aria-labelledby={`tab-reportes-${pestana}`}
        tabIndex={0}
        className="space-y-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {pestana === 'tendencia' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Agrupación:</span>
              <div role="radiogroup" aria-label="Agrupar tendencia por">
                {(
                  [
                    ['DIA', 'Día'],
                    ['SEMANA', 'Semana'],
                    ['MES', 'Mes'],
                  ] as const
                ).map(([valor, etiqueta]) => (
                  <Button
                    key={valor}
                    type="button"
                    size="sm"
                    variant={agrupacion === valor ? 'default' : 'outline'}
                    role="radio"
                    aria-checked={agrupacion === valor}
                    data-agrupacion={valor}
                    className="mr-2"
                    onClick={() => setAgrupacionManual(valor)}
                    onKeyDown={manejarTeclasAgrupacion}
                  >
                    {etiqueta}
                  </Button>
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                Automática: {obtenerAgrupacionAutomatica(filtros).toLocaleLowerCase('es-MX')}
              </span>
            </div>
            {consultaSerie.isError ? (
              <EstadoErrorSeccion
                error={consultaSerie.error}
                onReintentar={() => void consultaSerie.refetch()}
              />
            ) : consultaSerie.isPending ? (
              <CargandoSeccion />
            ) : (
              <Suspense fallback={<CargandoSeccion />}>
                <GraficaTendenciaDiferida datos={consultaSerie.data} agrupacion={agrupacion} />
              </Suspense>
            )}
          </>
        ) : null}

        {pestana === 'frecuentes' ? (
          consultaFrecuentes.isError ? (
            <EstadoErrorSeccion
              error={consultaFrecuentes.error}
              onReintentar={() => void consultaFrecuentes.refetch()}
            />
          ) : consultaFrecuentes.isPending ? (
            <CargandoSeccion />
          ) : (
            <Suspense fallback={<CargandoSeccion />}>
              <GraficasFrecuentesDiferidas datos={consultaFrecuentes.data} />
            </Suspense>
          )
        ) : null}

        {pestana === 'carga' ? (
          consultaCarga.isError ? (
            <EstadoErrorSeccion
              error={consultaCarga.error}
              onReintentar={() => void consultaCarga.refetch()}
            />
          ) : consultaCarga.isPending ? (
            <CargandoSeccion />
          ) : (
            <div className="space-y-6">
              <TablaOrdenable datos={consultaCarga.data} />
              <Suspense fallback={<CargandoSeccion />}>
                <GraficaCargaDiferida datos={consultaCarga.data} />
              </Suspense>
            </div>
          )
        ) : null}

        {pestana === 'satisfaccion' ? (
          consultaSatisfaccion.isError ? (
            <EstadoErrorSeccion
              error={consultaSatisfaccion.error}
              onReintentar={() => void consultaSatisfaccion.refetch()}
            />
          ) : consultaSatisfaccion.isPending ? (
            <CargandoSeccion />
          ) : (
            <div className="space-y-6">
              <Suspense fallback={<CargandoSeccion />}>
                <GraficaSatisfaccionDiferida datos={consultaSatisfaccion.data} />
              </Suspense>
              <section className="space-y-3" aria-labelledby="comentarios-reportes-titulo">
                <h2 id="comentarios-reportes-titulo" className="text-lg font-semibold">
                  Comentarios recientes
                </h2>
                {consultaSatisfaccion.data.comentariosRecientes.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No hay comentarios de evaluación para el periodo seleccionado.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {consultaSatisfaccion.data.comentariosRecientes.map((comentario) => (
                      <li key={`${comentario.folio}-${comentario.fecha}`} className="space-y-2 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            to={`/peticiones/${encodeURIComponent(comentario.folio)}`}
                            className="font-mono text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {comentario.folio}
                          </Link>
                          <span className="text-sm">
                            {numero.format(comentario.calificacion)} de 5 ·{' '}
                            {new Intl.DateTimeFormat('es-MX', {
                              dateStyle: 'medium',
                            }).format(new Date(comentario.fecha))}
                          </span>
                        </div>
                        <p className="break-words text-sm text-muted-foreground">
                          {comentario.comentario}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )
        ) : null}
      </div>
    </section>
  );
}
