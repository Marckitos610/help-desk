// Parámetros de atención, calendario laboral y días inhábiles del sistema.
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ContenedorPagina } from '@/componentes/comunes/ContenedorPagina';
import { DialogoConfirmacion } from '@/componentes/comunes/DialogoConfirmacion';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { SelectorFecha } from '@/componentes/comunes/SelectorFecha';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { useAreasAdmin } from '@/ganchos/administracion/useAreasAdmin';
import { usePrioridadesAdmin } from '@/ganchos/administracion/usePrioridadesAdmin';
import { claves } from '@/configuracion/clavesConsulta';
import {
  agregarDiaInhabil,
  eliminarDiaInhabil,
  obtener,
  guardar,
  eliminarConfiguracionArea,
  aplicarConfiguracionATodas,
} from '@/servicios/administracion/configuracionServicio';
import { parametrosConfiguracionEsquema } from '@/esquemas/sistemaEsquema';
import { normalizarError } from '@/servicios/clienteHttp';
import type { ConfiguracionGeneral, DiaInhabil } from '@/tipos/sistema';

const DIAS = [
  { valor: 1, etiqueta: 'Lunes' },
  { valor: 2, etiqueta: 'Martes' },
  { valor: 3, etiqueta: 'Miércoles' },
  { valor: 4, etiqueta: 'Jueves' },
  { valor: 5, etiqueta: 'Viernes' },
  { valor: 6, etiqueta: 'Sábado' },
  { valor: 0, etiqueta: 'Domingo' },
];
const DIAS_INHABILES_VACIOS: DiaInhabil[] = [];

const esquemaFormulario = parametrosConfiguracionEsquema.extend({
  tiemposObjetivoPorPrioridad: z.record(z.string(), z.number().int().min(1).max(100000)).optional(),
});
type DatosFormulario = z.infer<typeof esquemaFormulario>;

function parametrosDe(configuracion: ConfiguracionGeneral): DatosFormulario {
  return {
    plazoConfirmacionDias: configuracion.plazoConfirmacionDias,
    horaInicio: configuracion.horaInicio,
    horaFin: configuracion.horaFin,
    diasLaborables: configuracion.diasLaborables,
    umbralProximaAVencerPorcentaje: configuracion.umbralProximaAVencerPorcentaje,
    tiemposObjetivoPorPrioridad: Object.fromEntries(
      Object.entries(configuracion.tiemposObjetivoPorPrioridad ?? {}).map(([id, valor]) => [
        id,
        valor,
      ]),
    ),
  };
}

export function PaginaConfiguracion() {
  const [areaId, setAreaId] = useState<number | null>(null);
  const [confirmarHerencia, setConfirmarHerencia] = useState(false);
  const [confirmarAplicar, setConfirmarAplicar] = useState(false);
  const [preferenciasPropias, setPreferenciasPropias] = useState<Record<number, boolean>>({});
  const [areaPendiente, setAreaPendiente] = useState<number | null | undefined>();
  const areas = useAreasAdmin();
  const prioridades = usePrioridadesAdmin();
  const configuracionesPropias = useQuery({
    queryKey: ['admin', 'configuracion', 'areas-propias', areas.data?.map((area) => area.id)],
    enabled: areaId === null && Boolean(areas.data?.length),
    queryFn: async () =>
      Promise.all((areas.data ?? []).filter((area) => area.activo).map((area) => obtener(area.id))),
  });
  const cantidadPropias =
    configuracionesPropias.data?.filter((config) => config.usaConfiguracionPropia).length ?? 0;
  const consulta = useQuery({
    queryKey: claves.admin.configuracion(areaId),
    queryFn: () => obtener(areaId),
  });
  const usarPropia =
    areaId !== null &&
    (preferenciasPropias[areaId] ?? Boolean(consulta.data?.usaConfiguracionPropia));
  function actualizarUsoPropio(valor: boolean) {
    if (areaId !== null) setPreferenciasPropias((actuales) => ({ ...actuales, [areaId]: valor }));
  }
  const clienteConsultas = useQueryClient();
  const [diasInhabilesLocales, setDiasInhabilesLocales] = useState<DiaInhabil[] | null>(null);
  const [diasOriginalesLocales, setDiasOriginalesLocales] = useState<DiaInhabil[] | null>(null);
  const [fechaNueva, setFechaNueva] = useState<Date>();
  const [descripcionNueva, setDescripcionNueva] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const formulario = useForm<DatosFormulario>({
    resolver: zodResolver(esquemaFormulario),
    defaultValues: {
      plazoConfirmacionDias: 3,
      horaInicio: '09:00',
      horaFin: '17:00',
      diasLaborables: [1, 2, 3, 4, 5],
      umbralProximaAVencerPorcentaje: 25,
      tiemposObjetivoPorPrioridad: {},
    },
  });
  const diasSeleccionados = useWatch({ control: formulario.control, name: 'diasLaborables' }) ?? [];
  const diasInhabiles =
    diasInhabilesLocales ?? consulta.data?.diasInhabiles ?? DIAS_INHABILES_VACIOS;
  const diasOriginales =
    diasOriginalesLocales ?? consulta.data?.diasInhabiles ?? DIAS_INHABILES_VACIOS;
  const diasModificados = useMemo(
    () => JSON.stringify(diasInhabiles) !== JSON.stringify(diasOriginales),
    [diasInhabiles, diasOriginales],
  );
  const hayCambios =
    formulario.formState.isDirty ||
    diasModificados ||
    (areaId !== null && usarPropia !== Boolean(consulta.data?.usaConfiguracionPropia));
  const bloqueador = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hayCambios &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  useEffect(() => {
    if (consulta.data) {
      formulario.reset({
        ...parametrosDe(consulta.data),
        tiemposObjetivoPorPrioridad:
          consulta.data.tiemposObjetivoPorPrioridad ??
          Object.fromEntries(
            (prioridades.data ?? []).map((prioridad) => [
              prioridad.id,
              prioridad.tiempoObjetivoMinutos,
            ]),
          ),
      });
    }
  }, [consulta.data, formulario, prioridades.data]);

  useEffect(() => {
    if (!hayCambios) return;
    function prevenirSalida(evento: BeforeUnloadEvent) {
      evento.preventDefault();
      evento.returnValue = '';
    }
    window.addEventListener('beforeunload', prevenirSalida);
    return () => window.removeEventListener('beforeunload', prevenirSalida);
  }, [hayCambios]);

  const mutacion = useMutation({
    mutationFn: async (datos: DatosFormulario) => {
      const fechasOriginales = new Map(diasOriginales.map((dia) => [dia.fecha, dia]));
      const fechasActuales = new Map(diasInhabiles.map((dia) => [dia.fecha, dia]));
      await guardar({ ...datos, diasInhabiles }, areaId);
      if (areaId === null) {
        for (const dia of diasOriginales) {
          if (!fechasActuales.has(dia.fecha)) await eliminarDiaInhabil(dia.fecha);
        }
        for (const dia of diasInhabiles) {
          if (!fechasOriginales.has(dia.fecha)) await agregarDiaInhabil(dia);
        }
      }
    },
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ['admin', 'configuracion'] });
      formulario.reset(formulario.getValues());
      setDiasOriginalesLocales(diasInhabiles);
      toast.success(
        areaId === null ? 'Configuración general guardada' : 'Configuración del área guardada',
      );
    },
  });

  function alternarDia(dia: number, marcado: boolean): void {
    const siguientes = marcado
      ? [...new Set([...diasSeleccionados, dia])]
      : diasSeleccionados.filter((valor) => valor !== dia);
    formulario.setValue('diasLaborables', siguientes, { shouldDirty: true, shouldValidate: true });
  }

  function agregarDia(): void {
    if (!fechaNueva || !descripcionNueva.trim()) return;
    const fecha = format(fechaNueva, 'yyyy-MM-dd');
    if (diasInhabiles.some((dia) => dia.fecha === fecha)) {
      toast.error('Esa fecha ya está en el calendario.');
      return;
    }
    setDiasInhabilesLocales((actuales) =>
      [...actuales, { fecha, descripcion: descripcionNueva.trim() }].sort((a, b) =>
        a.fecha.localeCompare(b.fecha),
      ),
    );
    setFechaNueva(undefined);
    setDescripcionNueva('');
  }

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    setMensajeError('');
    void formulario.handleSubmit(async (datos) => {
      try {
        await mutacion.mutateAsync(datos);
      } catch (error: unknown) {
        setMensajeError(normalizarError(error).mensaje);
      }
    })(evento);
  }

  if (consulta.isPending)
    return (
      <ContenedorPagina>
        <p role="status">Cargando configuración…</p>
      </ContenedorPagina>
    );
  if (consulta.isError || !consulta.data)
    return (
      <ContenedorPagina>
        <p role="alert" className="text-destructive">
          No fue posible cargar la configuración.
        </p>
      </ContenedorPagina>
    );

  return (
    <ContenedorPagina>
      <EncabezadoPagina
        titulo="Configuración"
        descripcion="Define jornadas, plazos y umbrales para toda la empresa o por área."
      />
      <div className="grid gap-3 sm:grid-cols-[minmax(14rem,22rem)_1fr] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="ambito-configuracion">
            {areaId === null ? 'Configuración general (todas las áreas)' : 'Configuración por área'}
          </Label>
          <SelectorArea
            id="ambito-configuracion"
            value={areaId}
            onChange={(siguiente) => {
              if (hayCambios) setAreaPendiente(siguiente);
              else {
                setAreaId(siguiente);
                setDiasInhabilesLocales(null);
                setDiasOriginalesLocales(null);
              }
            }}
            soloActivas
            incluirTodas
          />
        </div>
        {areaId === null ? (
          <Button
            type="button"
            variant="outline"
            className="sm:justify-self-end"
            onClick={() => setConfirmarAplicar(true)}
          >
            Aplicar a todas las áreas
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            {consulta.data?.usaConfiguracionPropia
              ? 'Configuración propia'
              : 'Usa la configuración general'}
          </p>
        )}
      </div>
      {areaId !== null ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={usarPropia}
            onChange={(evento) => {
              if (!evento.currentTarget.checked && consulta.data?.usaConfiguracionPropia)
                setConfirmarHerencia(true);
              else actualizarUsoPropio(evento.currentTarget.checked);
            }}
          />
          Usar configuración propia
        </label>
      ) : null}
      <form className="space-y-6" onSubmit={enviar}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Plazos y jornada</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <fieldset
                disabled={areaId !== null && !usarPropia}
                className="space-y-5 disabled:opacity-60"
              >
                <div className="space-y-2">
                  <Label htmlFor="plazo-confirmacion">Plazo de confirmación (días hábiles)</Label>
                  <Input
                    id="plazo-confirmacion"
                    type="number"
                    min={1}
                    max={30}
                    {...formulario.register('plazoConfirmacionDias', { valueAsNumber: true })}
                  />
                  {formulario.formState.errors.plazoConfirmacionDias ? (
                    <p className="text-sm text-destructive">
                      {formulario.formState.errors.plazoConfirmacionDias.message}
                    </p>
                  ) : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="hora-inicio">Inicio de jornada</Label>
                    <Input id="hora-inicio" type="time" {...formulario.register('horaInicio')} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hora-fin">Fin de jornada</Label>
                    <Input id="hora-fin" type="time" {...formulario.register('horaFin')} />
                  </div>
                </div>
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium">Días laborables</legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-3">
                    {DIAS.map((dia) => (
                      <label key={dia.valor} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          checked={diasSeleccionados.includes(dia.valor)}
                          onChange={(evento) =>
                            alternarDia(dia.valor, evento.currentTarget.checked)
                          }
                        />
                        {dia.etiqueta}
                      </label>
                    ))}
                  </div>
                  {formulario.formState.errors.diasLaborables ? (
                    <p className="text-sm text-destructive">Selecciona al menos un día.</p>
                  ) : null}
                </fieldset>
                <div className="space-y-2">
                  <Label htmlFor="umbral-vencimiento">Umbral de próxima a vencer (%)</Label>
                  <Input
                    id="umbral-vencimiento"
                    type="number"
                    min={5}
                    max={90}
                    {...formulario.register('umbralProximaAVencerPorcentaje', {
                      valueAsNumber: true,
                    })}
                  />
                  {formulario.formState.errors.umbralProximaAVencerPorcentaje ? (
                    <p className="text-sm text-destructive">
                      {formulario.formState.errors.umbralProximaAVencerPorcentaje.message}
                    </p>
                  ) : null}
                </div>
                {(prioridades.data ?? []).length > 0 ? (
                  <fieldset className="space-y-3">
                    <legend className="text-sm font-medium">
                      Tiempos objetivo por prioridad (minutos)
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {prioridades.data?.map((prioridad) => (
                        <div key={prioridad.id} className="space-y-1.5">
                          <Label htmlFor={`tiempo-prioridad-${prioridad.id}`}>
                            {prioridad.nombre}
                          </Label>
                          <Input
                            id={`tiempo-prioridad-${prioridad.id}`}
                            type="number"
                            min={1}
                            max={100000}
                            {...formulario.register(`tiemposObjetivoPorPrioridad.${prioridad.id}`, {
                              valueAsNumber: true,
                            })}
                          />
                        </div>
                      ))}
                    </div>
                  </fieldset>
                ) : null}
              </fieldset>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Días inhábiles</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div className="space-y-2">
                  <Label htmlFor="dia-inhabil-fecha">Fecha</Label>
                  {areaId === null ? (
                    <SelectorFecha
                      id="dia-inhabil-fecha"
                      value={fechaNueva}
                      onChange={setFechaNueva}
                      placeholder="Selecciona fecha"
                      permitirFuturo
                    />
                  ) : (
                    <p className="rounded-md border bg-muted p-2 text-sm text-muted-foreground">
                      Los días inhábiles aplican a todas las áreas.
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dia-inhabil-descripcion">Descripción</Label>
                  <Input
                    id="dia-inhabil-descripcion"
                    value={descripcionNueva}
                    maxLength={120}
                    onChange={(evento) => setDescripcionNueva(evento.currentTarget.value)}
                    placeholder="Día de la Revolución"
                    disabled={areaId !== null}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={agregarDia}
                  disabled={areaId !== null || !fechaNueva || !descripcionNueva.trim()}
                  aria-label="Agregar día inhábil"
                >
                  <CalendarPlus aria-hidden="true" />
                </Button>
              </div>
              <ul className="divide-y divide-border rounded-md border border-border">
                {diasInhabiles.map((dia) => (
                  <li key={dia.fecha} className="flex items-center justify-between gap-3 p-3">
                    <span className="min-w-0">
                      <time className="font-medium tabular-nums" dateTime={dia.fecha}>
                        {format(new Date(`${dia.fecha}T12:00:00`), 'd MMM yyyy', { locale: es })}
                      </time>
                      <span className="ml-3 text-sm text-muted-foreground">{dia.descripcion}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Quitar ${dia.descripcion}`}
                      disabled={areaId !== null}
                      onClick={() =>
                        setDiasInhabilesLocales((actuales) =>
                          (actuales ?? diasInhabiles).filter(
                            (actual) => actual.fecha !== dia.fecha,
                          ),
                        )
                      }
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
                {diasInhabiles.length === 0 ? (
                  <li className="p-4 text-sm text-muted-foreground">
                    No hay días inhábiles registrados.
                  </li>
                ) : null}
              </ul>
            </CardContent>
          </Card>
        </div>
        {mensajeError ? (
          <p role="alert" className="text-sm text-destructive">
            {mensajeError}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={!hayCambios || mutacion.isPending || (areaId !== null && !usarPropia)}
          >
            {mutacion.isPending ? 'Guardando…' : 'Guardar configuración'}
          </Button>
        </div>
      </form>
      <DialogoConfirmacion
        open={bloqueador.state === 'blocked'}
        onOpenChange={(abierto) => {
          if (!abierto && bloqueador.state === 'blocked') bloqueador.reset();
        }}
        titulo="Descartar cambios"
        descripcion="Hay cambios sin guardar. Si sales ahora, se perderán."
        textoConfirmar="Salir sin guardar"
        varianteDestructiva
        onConfirmar={() => {
          if (bloqueador.state === 'blocked') bloqueador.proceed();
        }}
      />
      <DialogoConfirmacion
        open={confirmarHerencia}
        onOpenChange={setConfirmarHerencia}
        titulo="Volver a la configuración general"
        descripcion="Se descartarán los parámetros propios del área y volverá a heredar los valores generales."
        textoConfirmar="Volver a heredar"
        onConfirmar={() => {
          if (areaId === null) return;
          void eliminarConfiguracionArea(areaId).then(async () => {
            actualizarUsoPropio(false);
            await clienteConsultas.invalidateQueries({
              queryKey: claves.admin.configuracion(areaId),
            });
          });
        }}
      />
      <DialogoConfirmacion
        open={confirmarAplicar}
        onOpenChange={setConfirmarAplicar}
        titulo="Aplicar a todas las áreas"
        descripcion={`${cantidadPropias} áreas perderán su configuración propia y usarán la configuración general.`}
        textoConfirmar="Aplicar a todas"
        onConfirmar={() => {
          void aplicarConfiguracionATodas().then(async () => {
            await clienteConsultas.invalidateQueries({ queryKey: ['admin', 'configuracion'] });
            toast.success('Configuración general aplicada a todas las áreas.');
          });
        }}
      />
      <DialogoConfirmacion
        open={areaPendiente !== undefined}
        onOpenChange={(abierto) => {
          if (!abierto) setAreaPendiente(undefined);
        }}
        titulo="Descartar cambios"
        descripcion="Hay cambios sin guardar. Si cambias el ámbito, se perderán."
        textoConfirmar="Cambiar ámbito"
        varianteDestructiva
        onConfirmar={() => {
          if (areaPendiente !== undefined) setAreaId(areaPendiente);
          setAreaPendiente(undefined);
          formulario.reset();
          setDiasInhabilesLocales(null);
          setDiasOriginalesLocales(null);
        }}
      />
    </ContenedorPagina>
  );
}
