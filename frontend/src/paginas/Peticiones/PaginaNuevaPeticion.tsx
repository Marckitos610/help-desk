// Formulario accesible y confirmación de registro para nuevas peticiones.
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import axios from 'axios';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Clipboard, Loader2, RefreshCw } from 'lucide-react';
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { useNavigate, useBlocker } from 'react-router';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { Progress } from '@/componentes/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { Textarea } from '@/componentes/ui/textarea';
import { ZonaAdjuntos } from '@/componentes/peticiones/ZonaAdjuntos';
import { SelectorPrioridad } from '@/componentes/peticiones/SelectorPrioridad';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import { claves } from '@/configuracion/clavesConsulta';
import { crearPeticionFormularioEsquema } from '@/esquemas/crearPeticionEsquema';
import { useCrearPeticion } from '@/ganchos/peticiones/useCrearPeticion';
import { listarActivas as listarPrioridadesActivas } from '@/servicios/catalogos/prioridadesServicio';
import { listarActivosPorArea } from '@/servicios/catalogos/tiposIncidenciaServicio';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import type { PeticionResumen, SolicitudCrearPeticion } from '@/tipos/peticiones';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';
import type { z } from 'zod';

type DatosFormularioPeticion = z.input<typeof crearPeticionFormularioEsquema>;

const DialogoConfirmacionDiferido = lazy(async () => {
  const { DialogoConfirmacion } = await import('@/componentes/comunes/DialogoConfirmacion');
  return { default: DialogoConfirmacion };
});

const VALORES_INICIALES: DatosFormularioPeticion = {
  areaId: 0,
  tipoIncidenciaId: 0,
  prioridadId: 0,
  asunto: '',
  descripcion: '',
  archivos: [],
};
const ARCHIVOS_VACIOS: File[] = [];

const CAMPOS_EN_ORDEN: (keyof DatosFormularioPeticion)[] = [
  'areaId',
  'tipoIncidenciaId',
  'asunto',
  'descripcion',
  'prioridadId',
  'archivos',
];

function esErrorDeRed(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (!error.response ||
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ERR_NETWORK')
  );
}

function formatearFechaObjetivo(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export function PaginaNuevaPeticion() {
  const navegar = useNavigate();
  const [peticionRegistrada, setPeticionRegistrada] = useState<PeticionResumen | null>(null);
  const [mensajeRegistro, setMensajeRegistro] = useState('');
  const [errorRed, setErrorRed] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const idempotenciaRef = useRef<string | null>(null);
  const errorRedRef = useRef(false);
  const registroEnCursoRef = useRef(false);
  const tituloConfirmacionRef = useRef<HTMLHeadingElement>(null);
  const mutacion = useCrearPeticion();
  const formulario = useForm<DatosFormularioPeticion>({
    resolver: zodResolver(crearPeticionFormularioEsquema),
    defaultValues: VALORES_INICIALES,
  });
  const errores = formulario.formState.errors;
  const estaModificado = formulario.formState.isDirty && peticionRegistrada === null;
  const enviando = formulario.formState.isSubmitting || mutacion.isPending;
  const areaId = useWatch({ control: formulario.control, name: 'areaId' });
  const tipoIncidenciaId = useWatch({
    control: formulario.control,
    name: 'tipoIncidenciaId',
  });
  const prioridadId = useWatch({ control: formulario.control, name: 'prioridadId' });
  const asunto = useWatch({ control: formulario.control, name: 'asunto' }) ?? '';
  const descripcion = useWatch({ control: formulario.control, name: 'descripcion' }) ?? '';
  const archivos = useWatch({ control: formulario.control, name: 'archivos' }) ?? ARCHIVOS_VACIOS;
  const consultaAreas = useQuery({
    queryKey: claves.catalogos.areas(),
    queryFn: listarAreasActivas,
  });
  const consultaTipos = useQuery({
    queryKey: claves.catalogos.tiposIncidenciaPorArea(areaId),
    queryFn: () => listarActivosPorArea(areaId),
    enabled: areaId > 0,
  });
  const consultaPrioridades = useQuery({
    queryKey: claves.catalogos.prioridades(),
    queryFn: listarPrioridadesActivas,
  });
  const tiposIncidencia = consultaTipos.data ?? [];
  const prioridades = consultaPrioridades.data ?? [];

  const bloqueo = useBlocker(
    ({ currentLocation, nextLocation }) =>
      estaModificado &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  useEffect(() => {
    if (errorRedRef.current) {
      idempotenciaRef.current = null;
      errorRedRef.current = false;
      setErrorRed(false);
      setMensajeRegistro('');
    }
  }, [areaId, tipoIncidenciaId, prioridadId, asunto, descripcion, archivos]);

  useEffect(() => {
    if (peticionRegistrada) {
      tituloConfirmacionRef.current?.focus();
    }
  }, [peticionRegistrada]);

  useEffect(() => {
    if (!estaModificado) {
      return;
    }
    function prevenirSalida(evento: BeforeUnloadEvent): void {
      evento.preventDefault();
      evento.returnValue = '';
    }
    window.addEventListener('beforeunload', prevenirSalida);
    return () => window.removeEventListener('beforeunload', prevenirSalida);
  }, [estaModificado]);

  function enfocarPrimerErrorCliente(
    erroresFormulario: FieldErrors<DatosFormularioPeticion>,
  ): void {
    const campo = CAMPOS_EN_ORDEN.find((nombre) => Boolean(erroresFormulario[nombre]));
    if (campo) {
      formulario.setFocus(campo);
    }
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    void formulario.handleSubmit(registrar, enfocarPrimerErrorCliente)(evento);
  }

  function enfocarPrimerErrorServidor(erroresCampo: Record<string, string>): void {
    const campo = CAMPOS_EN_ORDEN.find((nombre) => Boolean(erroresCampo[nombre]));
    if (campo) {
      formulario.setFocus(campo);
    }
  }

  async function registrar(datos: DatosFormularioPeticion): Promise<void> {
    if (registroEnCursoRef.current) {
      return;
    }
    registroEnCursoRef.current = true;
    try {
      await enviarPeticion(datos);
    } finally {
      registroEnCursoRef.current = false;
    }
  }

  async function enviarPeticion(datos: DatosFormularioPeticion): Promise<void> {
    setMensajeRegistro('');
    setErrorRed(false);
    errorRedRef.current = false;
    setProgreso(0);

    let claveIdempotencia = idempotenciaRef.current;
    if (!claveIdempotencia) {
      try {
        claveIdempotencia = window.crypto.randomUUID();
        idempotenciaRef.current = claveIdempotencia;
      } catch {
        setMensajeRegistro('No fue posible iniciar el registro seguro. Intenta de nuevo.');
        return;
      }
    }

    const { archivos: archivosAdjuntos, ...datosSolicitud } = datos;
    const solicitud: SolicitudCrearPeticion = datosSolicitud;
    try {
      const resultado = await mutacion.mutateAsync({
        datos: solicitud,
        archivos: archivosAdjuntos,
        claveIdempotencia,
        alProgresar: setProgreso,
      });
      setPeticionRegistrada(resultado);
      setErrorRed(false);
      errorRedRef.current = false;
      idempotenciaRef.current = null;
      formulario.reset(VALORES_INICIALES);
      mutacion.reset();
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      enfocarPrimerErrorServidor(resultado.erroresCampo);
      setMensajeRegistro(resultado.mensaje);
      const esRed = esErrorDeRed(error);
      setErrorRed(esRed);
      errorRedRef.current = esRed;
      if (!esRed) {
        idempotenciaRef.current = null;
      }
      mutacion.reset();
    }
  }

  function manejarNuevaPeticion(): void {
    try {
      idempotenciaRef.current = window.crypto.randomUUID();
    } catch {
      toast.error('No fue posible iniciar un nuevo registro seguro.');
      return;
    }
    setPeticionRegistrada(null);
    setMensajeRegistro('');
    setErrorRed(false);
    errorRedRef.current = false;
    setProgreso(0);
    formulario.reset(VALORES_INICIALES);
    mutacion.reset();
  }

  async function copiarFolio(): Promise<void> {
    if (!peticionRegistrada) {
      return;
    }
    try {
      await navigator.clipboard.writeText(peticionRegistrada.folio);
      toast.success('Folio copiado');
    } catch {
      toast.error('No fue posible copiar el folio.');
    }
  }

  const errorArea = errores.areaId?.message;
  const errorTipo = errores.tipoIncidenciaId?.message;
  const errorAsunto = errores.asunto?.message;
  const errorDescripcion = errores.descripcion?.message;
  const errorPrioridad = errores.prioridadId?.message;
  const errorArchivos = errores.archivos?.message;

  if (peticionRegistrada) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-6" aria-labelledby="confirmacion-titulo">
        <div className="space-y-4 rounded-lg border border-border bg-card p-5 sm:p-8">
          <CheckCircle2 className="size-10 text-foreground" aria-hidden="true" />
          <h1
            ref={tituloConfirmacionRef}
            id="confirmacion-titulo"
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight focus:outline-none"
          >
            Petición registrada
          </h1>
          <p className="text-muted-foreground">
            Tu petición se envió a la bandeja de {peticionRegistrada.area.nombre}. Puedes consultar
            su estado en cualquier momento.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-2xl font-semibold tracking-wide">
              {peticionRegistrada.folio}
            </p>
            <Button type="button" variant="outline" onClick={() => void copiarFolio()}>
              <Clipboard aria-hidden="true" />
              Copiar folio
            </Button>
          </div>
          <dl className="grid gap-3 rounded-md border border-border p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Área</dt>
              <dd className="font-medium">{peticionRegistrada.area.nombre}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Tipo</dt>
              <dd className="font-medium">{peticionRegistrada.tipoIncidencia.nombre}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Prioridad</dt>
              <dd className="font-medium">
                <InsigniaPrioridad prioridad={peticionRegistrada.prioridad} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Fecha objetivo de atención</dt>
              <dd className="font-medium">
                {formatearFechaObjetivo(peticionRegistrada.fechaVencimiento)}
              </dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              onClick={() => navegar(`/peticiones/${encodeURIComponent(peticionRegistrada.folio)}`)}
            >
              Ver petición
            </Button>
            <Button type="button" variant="outline" onClick={() => navegar('/peticiones')}>
              Ir a mis peticiones
            </Button>
            <Button type="button" variant="outline" onClick={manejarNuevaPeticion}>
              <RefreshCw aria-hidden="true" />
              Registrar otra petición
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const hayErrorCatalogos =
    consultaAreas.isError || consultaTipos.isError || consultaPrioridades.isError;

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Nueva petición"
        descripcion="Elige el área a la que va dirigido tu reporte o solicitud y describe el caso."
      />

      {mensajeRegistro ? (
        <Alert variant="destructive">
          <AlertTitle>No fue posible registrar la petición</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>{mensajeRegistro}</span>
            {errorRed ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={enviando}
                onClick={() => void formulario.handleSubmit(registrar, enfocarPrimerErrorCliente)()}
              >
                Reintentar
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <form className="space-y-8" noValidate onSubmit={manejarEnvio}>
        <fieldset disabled={enviando} className="space-y-8 disabled:opacity-70">
          <section className="space-y-4" aria-labelledby="peticion-seccion-area">
            <div className="space-y-1">
              <h2 id="peticion-seccion-area" className="text-lg font-semibold">
                Área y tipo
              </h2>
              <p className="text-sm text-muted-foreground">
                Selecciona dónde debe atenderse y clasifica el reporte o solicitud.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="peticion-area-selector">Área</Label>
                <Controller
                  control={formulario.control}
                  name="areaId"
                  render={({ field }) => (
                    <SelectorArea
                      id="peticion-area-selector"
                      triggerRef={field.ref}
                      soloActivas
                      value={field.value > 0 ? field.value : null}
                      onChange={(seleccionada) => {
                        if (seleccionada !== areaId) {
                          field.onChange(seleccionada ?? 0);
                          formulario.setValue('tipoIncidenciaId', 0, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          formulario.clearErrors('tipoIncidenciaId');
                        }
                      }}
                      disabled={enviando}
                      invalid={Boolean(errorArea)}
                      describedBy={errorArea ? 'peticion-area-error' : undefined}
                    />
                  )}
                />
                {consultaAreas.isError ? (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-destructive" role="alert">
                      {normalizarError(consultaAreas.error).mensaje}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void consultaAreas.refetch()}
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : null}
                {errorArea ? (
                  <p id="peticion-area-error" className="text-sm text-destructive">
                    {errorArea}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="peticion-tipo">Tipo de incidencia</Label>
                <Controller
                  control={formulario.control}
                  name="tipoIncidenciaId"
                  render={({ field }) => (
                    <Select
                      value={field.value > 0 ? String(field.value) : ''}
                      onValueChange={(seleccion) => field.onChange(Number(seleccion))}
                      disabled={
                        enviando ||
                        areaId <= 0 ||
                        consultaTipos.isPending ||
                        consultaTipos.isError ||
                        tiposIncidencia.length === 0
                      }
                    >
                      <SelectTrigger
                        ref={field.ref}
                        id="peticion-tipo"
                        aria-label="Tipo de incidencia"
                        aria-invalid={Boolean(errorTipo)}
                        aria-describedby={
                          [
                            'peticion-tipo-ayuda',
                            errorTipo ? 'peticion-tipo-error' : '',
                            consultaTipos.isError ? 'peticion-tipo-error-consulta' : '',
                            areaId > 0 &&
                            !consultaTipos.isPending &&
                            !consultaTipos.isError &&
                            tiposIncidencia.length === 0
                              ? 'peticion-tipo-vacio'
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' ') || undefined
                        }
                      >
                        <SelectValue
                          placeholder={
                            areaId <= 0
                              ? 'Primero elige un área'
                              : consultaTipos.isPending
                                ? 'Cargando tipos...'
                                : 'Selecciona un tipo'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {tiposIncidencia.map((tipo) => (
                          <SelectItem key={tipo.id} value={String(tipo.id)}>
                            {tipo.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p id="peticion-tipo-ayuda" className="text-xs text-muted-foreground">
                  {tiposIncidencia.find((tipo) => tipo.id === tipoIncidenciaId)?.descripcion ?? ''}
                </p>
                {consultaTipos.isError ? (
                  <div className="flex items-center justify-between gap-2">
                    <p
                      id="peticion-tipo-error-consulta"
                      className="text-sm text-destructive"
                      role="alert"
                    >
                      {normalizarError(consultaTipos.error).mensaje}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void consultaTipos.refetch()}
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : null}
                {areaId > 0 &&
                !consultaTipos.isPending &&
                !consultaTipos.isError &&
                tiposIncidencia.length === 0 ? (
                  <p id="peticion-tipo-vacio" className="text-sm text-muted-foreground">
                    Esta área no tiene tipos disponibles por ahora.
                  </p>
                ) : null}
                {errorTipo ? (
                  <p id="peticion-tipo-error" className="text-sm text-destructive">
                    {errorTipo}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="space-y-4" aria-labelledby="peticion-seccion-detalle">
            <div className="space-y-1">
              <h2 id="peticion-seccion-detalle" className="text-lg font-semibold">
                Detalle
              </h2>
              <p className="text-sm text-muted-foreground">
                Describe la situación con información suficiente para su atención.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="peticion-asunto">Asunto</Label>
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {asunto.length}/120 caracteres
                </span>
              </div>
              <Input
                id="peticion-asunto"
                maxLength={120}
                aria-invalid={Boolean(errorAsunto)}
                aria-describedby={errorAsunto ? 'peticion-asunto-error' : undefined}
                {...formulario.register('asunto')}
              />
              {errorAsunto ? (
                <p id="peticion-asunto-error" className="text-sm text-destructive">
                  {errorAsunto}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="peticion-descripcion">Descripción</Label>
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {descripcion.length}/2000 caracteres
                </span>
              </div>
              <Textarea
                id="peticion-descripcion"
                rows={6}
                maxLength={2000}
                aria-invalid={Boolean(errorDescripcion)}
                aria-describedby={
                  errorDescripcion
                    ? 'peticion-descripcion-ayuda peticion-descripcion-error'
                    : 'peticion-descripcion-ayuda'
                }
                {...formulario.register('descripcion')}
              />
              <p id="peticion-descripcion-ayuda" className="text-xs text-muted-foreground">
                Incluye qué ocurre, dónde y desde cuándo. No compartas contraseñas.
              </p>
              {errorDescripcion ? (
                <p id="peticion-descripcion-error" className="text-sm text-destructive">
                  {errorDescripcion}
                </p>
              ) : null}
            </div>
          </section>

          <section className="space-y-4" aria-labelledby="peticion-seccion-prioridad">
            <div className="space-y-1">
              <h2 id="peticion-seccion-prioridad" className="text-lg font-semibold">
                Prioridad
              </h2>
              <p className="text-sm text-muted-foreground">
                El área puede ajustar la prioridad tras revisar el caso.
              </p>
              {/* Pendiente de confirmar con backend si el área puede ajustar la prioridad. */}
            </div>
            {consultaPrioridades.isPending ? (
              <p className="text-sm text-muted-foreground" role="status">
                Cargando prioridades...
              </p>
            ) : consultaPrioridades.isError ? (
              <div className="flex flex-wrap items-center gap-2" role="alert">
                <p className="text-sm text-destructive">
                  {normalizarError(consultaPrioridades.error).mensaje}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void consultaPrioridades.refetch()}
                >
                  Reintentar
                </Button>
              </div>
            ) : prioridades.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay prioridades disponibles por ahora.
              </p>
            ) : (
              <Controller
                control={formulario.control}
                name="prioridadId"
                render={({ field }) => (
                  <SelectorPrioridad
                    prioridades={prioridades}
                    value={field.value > 0 ? field.value : null}
                    onChange={field.onChange}
                    itemRef={field.ref}
                    disabled={enviando}
                    invalid={Boolean(errorPrioridad)}
                    describedBy={errorPrioridad ? 'peticion-prioridad-error' : undefined}
                  />
                )}
              />
            )}
            {errorPrioridad ? (
              <p id="peticion-prioridad-error" className="text-sm text-destructive">
                {errorPrioridad}
              </p>
            ) : null}
          </section>

          <section className="space-y-4" aria-labelledby="peticion-seccion-archivos">
            <div className="space-y-1">
              <h2 id="peticion-seccion-archivos" className="text-lg font-semibold">
                Archivos adjuntos (opcional)
              </h2>
              <p className="text-sm text-muted-foreground">
                Puedes incluir capturas o documentos que faciliten la revisión.
              </p>
            </div>
            <Controller
              control={formulario.control}
              name="archivos"
              render={({ field }) => (
                <ZonaAdjuntos
                  id="peticion-archivos"
                  value={field.value}
                  onChange={field.onChange}
                  buttonRef={field.ref}
                  disabled={enviando}
                  invalid={Boolean(errorArchivos)}
                  errorMessage={errorArchivos}
                />
              )}
            />
          </section>
        </fieldset>

        {enviando && archivos.length > 0 ? (
          <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Subiendo archivos...</span>
              <span>{progreso}%</span>
            </div>
            <Progress value={progreso} aria-label={`Carga de archivos: ${progreso}%`} />
          </div>
        ) : null}

        {hayErrorCatalogos ? (
          <p className="text-sm text-muted-foreground">
            Revisa el estado de los catálogos antes de enviar el formulario.
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled={enviando}
            onClick={() => navegar('/peticiones')}
          >
            Cancelar
          </Button>
          <Button type="submit" className="w-full sm:w-auto" disabled={enviando}>
            {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Registrar petición
          </Button>
        </div>
      </form>

      {bloqueo.state === 'blocked' ? (
        <Suspense fallback={null}>
          <DialogoConfirmacionDiferido
            open
            onOpenChange={(abierto) => {
              if (!abierto && bloqueo.state === 'blocked') {
                bloqueo.reset();
              }
            }}
            titulo="Tienes cambios sin guardar"
            descripcion="¿Quieres salir?"
            textoConfirmar="Salir"
            onConfirmar={() => {
              if (bloqueo.state === 'blocked') {
                bloqueo.proceed();
              }
            }}
          />
        </Suspense>
      ) : null}
    </section>
  );
}
