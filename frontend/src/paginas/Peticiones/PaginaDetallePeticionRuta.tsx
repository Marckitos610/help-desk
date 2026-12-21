// Detalle autenticado de una petición con actividad y acciones basadas en permisos del API.
import { lazy, Suspense, useRef, useState, type KeyboardEvent } from 'react';
import axios from 'axios';
import { addBusinessDays, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowLeft, Clipboard, Loader2 } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/componentes/ui/button';
import { AccionesPeticionDiferidas } from '@/componentes/peticiones/AccionesPeticionDiferidas';
import { InsigniaEstadoPeticion } from '@/componentes/peticiones/InsigniaEstadoPeticion';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import { IndicadorVencimiento } from '@/componentes/peticiones/IndicadorVencimiento';
import { useBitacora } from '@/ganchos/peticiones/useBitacora';
import { useComentarios } from '@/ganchos/peticiones/useComentarios';
import { useConfirmarPeticion } from '@/ganchos/peticiones/useConfirmarPeticion';
import { useDetallePeticion } from '@/ganchos/peticiones/useDetallePeticion';
import { normalizarError } from '@/servicios/clienteHttp';
import { extraerNumeroFolio } from '@/utilidades/folios';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';

const ListaAdjuntosDiferida = lazy(async () => {
  const { ListaAdjuntos } = await import('@/componentes/peticiones/ListaAdjuntos');
  return { default: ListaAdjuntos };
});

const HiloComentariosDiferido = lazy(async () => {
  const { HiloComentarios } = await import('@/componentes/peticiones/HiloComentarios');
  return { default: HiloComentarios };
});

const LineaTiempoDiferida = lazy(async () => {
  const { LineaTiempoBitacora } = await import('@/componentes/peticiones/LineaTiempoBitacora');
  return { default: LineaTiempoBitacora };
});

const EvaluacionDiferida = lazy(async () => {
  const { EvaluacionAtencion } = await import('@/componentes/peticiones/EvaluacionAtencion');
  return { default: EvaluacionAtencion };
});

const DialogoConfirmacionDiferido = lazy(async () => {
  const { DialogoConfirmacion } = await import('@/componentes/comunes/DialogoConfirmacion');
  return { default: DialogoConfirmacion };
});

const DialogoReabrirDiferido = lazy(async () => {
  const { DialogoReabrirPeticion } = await import('./componentes/DialogoReabrirPeticion');
  return { default: DialogoReabrirPeticion };
});

function obtenerEstadoError(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : undefined;
  }
  return undefined;
}

function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

function formatearFechaCierre(fecha: string): string {
  return format(addBusinessDays(new Date(fecha), 3), 'd MMM yyyy', { locale: es });
}

function CampoFecha({ etiqueta, fecha }: { etiqueta: string; fecha: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="mt-1 text-sm">
        {fecha ? (
          formatearFecha(fecha)
        ) : (
          <span className="text-muted-foreground">Sin registro</span>
        )}
      </dd>
    </div>
  );
}

export function PaginaDetallePeticionRuta() {
  const { numero: folioParametro } = useParams();
  if (!folioParametro || extraerNumeroFolio(folioParametro) === null) {
    return (
      <section className="space-y-4 rounded-lg border border-border p-6 text-center">
        <h1 className="text-xl font-semibold">Página no encontrada</h1>
        <p className="text-sm text-muted-foreground">La dirección solicitada no es válida.</p>
        <Button asChild variant="outline">
          <Link to="/peticiones">
            <ArrowLeft aria-hidden="true" />
            Ir a mis peticiones
          </Link>
        </Button>
      </section>
    );
  }
  return <DetallePeticion folio={folioParametro} />;
}

function DetallePeticion({ folio }: { folio: string }) {
  const [pestanaActiva, setPestanaActiva] = useState<'comentarios' | 'bitacora'>('comentarios');
  const [dialogoConfirmarAbierto, setDialogoConfirmarAbierto] = useState(false);
  const [dialogoReabrirAbierto, setDialogoReabrirAbierto] = useState(false);
  const [mensajeAccion, setMensajeAccion] = useState('');
  const pestanasRef = useRef<Array<HTMLButtonElement | null>>([]);
  const claveConfirmacionRef = useRef<string | null>(null);
  const consultaDetalle = useDetallePeticion(folio);
  const consultaComentarios = useComentarios(folio, Boolean(consultaDetalle.data));
  const consultaBitacora = useBitacora(folio, Boolean(consultaDetalle.data));
  const mutacionConfirmar = useConfirmarPeticion();

  async function confirmarSolucion(): Promise<void> {
    setMensajeAccion('');
    try {
      const claveIdempotencia = claveConfirmacionRef.current ?? window.crypto.randomUUID();
      claveConfirmacionRef.current = claveIdempotencia;
      await mutacionConfirmar.mutateAsync({ folio, claveIdempotencia });
      toast.success('Solución confirmada');
      setDialogoConfirmarAbierto(false);
      claveConfirmacionRef.current = null;
      mutacionConfirmar.reset();
    } catch (error: unknown) {
      setMensajeAccion(normalizarError(error).mensaje);
      mutacionConfirmar.reset();
    }
  }

  async function copiarFolio(): Promise<void> {
    try {
      await navigator.clipboard.writeText(folio);
      toast.success('Folio copiado');
    } catch {
      toast.error('No fue posible copiar el folio.');
    }
  }

  function reintentarConsulta(): void {
    void consultaDetalle.refetch();
    void consultaComentarios.refetch();
    void consultaBitacora.refetch();
  }

  function moverPestanaConTeclado(indiceActual: number, evento: KeyboardEvent<HTMLButtonElement>) {
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') {
      return;
    }
    evento.preventDefault();
    const indiceSiguiente = indiceActual === 0 ? 1 : 0;
    setPestanaActiva(indiceSiguiente === 0 ? 'comentarios' : 'bitacora');
    pestanasRef.current[indiceSiguiente]?.focus();
  }

  if (consultaDetalle.isPending) {
    return (
      <div
        className="flex items-center justify-center gap-2 rounded-lg border border-border p-10"
        role="status"
      >
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        Cargando detalle de la petición...
      </div>
    );
  }

  if (consultaDetalle.isError) {
    const estado = obtenerEstadoError(consultaDetalle.error);
    if (estado === 403 || estado === 404) {
      return (
        <section className="space-y-4 rounded-lg border border-border p-6 text-center">
          <h1 className="text-xl font-semibold">
            No encontramos esta petición o no tienes acceso a ella
          </h1>
          <Button asChild variant="outline">
            <Link to="/peticiones">
              <ArrowLeft aria-hidden="true" />
              Ir a mis peticiones
            </Link>
          </Button>
        </section>
      );
    }
    return (
      <section className="space-y-4 rounded-lg border border-border p-6 text-center" role="alert">
        <h1 className="text-xl font-semibold">No fue posible cargar la petición</h1>
        <p className="text-sm text-destructive">{normalizarError(consultaDetalle.error).mensaje}</p>
        <Button type="button" variant="outline" onClick={() => void consultaDetalle.refetch()}>
          Reintentar
        </Button>
      </section>
    );
  }

  const peticion = consultaDetalle.data;
  const permisos = peticion.permisos;

  return (
    <section className="space-y-6">
      <nav aria-label="Ruta de navegación" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/peticiones" className="underline-offset-4 hover:underline">
              Mis peticiones
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-mono text-foreground">
            {peticion.folio}
          </li>
        </ol>
      </nav>

      <header className="space-y-4">
        <h1 className="break-words text-2xl font-semibold tracking-tight">{peticion.asunto}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-medium">{peticion.folio}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Copiar folio"
            onClick={() => void copiarFolio()}
          >
            <Clipboard aria-hidden="true" />
          </Button>
          <InsigniaEstadoPeticion estado={peticion.estado} />
          <InsigniaPrioridad prioridad={peticion.prioridad} />
          <IndicadorVencimiento
            fechaCreacion={peticion.fechaCreacion}
            fechaVencimiento={peticion.fechaVencimiento}
            estado={peticion.estado}
            tiempoObjetivoMinutos={peticion.prioridad.tiempoObjetivoMinutos}
            mostrarSinVencimiento={false}
          />
        </div>
      </header>

      <AccionesPeticionDiferidas peticion={peticion} />

      {permisos.puedeConfirmar || permisos.puedeReabrir ? (
        <section className="space-y-3 rounded-lg border border-border bg-muted p-4">
          <p className="font-medium">
            El área marcó esta petición como resuelta. ¿La solución atendió tu caso?
          </p>
          {/* Pendiente de confirmar con backend: el cierre automático lo ejecuta el servidor. */}
          <p className="text-sm text-muted-foreground">
            Se cerrará automáticamente el{' '}
            {formatearFechaCierre(peticion.fechaResolucion ?? peticion.fechaActualizacion)} si no
            respondes.
          </p>
          {mensajeAccion ? (
            <p className="text-sm text-destructive" role="alert">
              {mensajeAccion}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            {permisos.puedeConfirmar ? (
              <Button type="button" onClick={() => setDialogoConfirmarAbierto(true)}>
                Sí, confirmar solución
              </Button>
            ) : null}
            {permisos.puedeReabrir ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogoReabrirAbierto(true)}
              >
                No se resolvió
              </Button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <aside className="order-first space-y-4 rounded-lg border border-border bg-card p-4 lg:sticky lg:top-20 lg:order-last lg:self-start">
          <h2 className="font-semibold">Datos de la petición</h2>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <dt className="text-xs text-muted-foreground">Área</dt>
              <dd className="mt-1 text-sm">{peticion.area.nombre}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Tipo de incidencia</dt>
              <dd className="mt-1 text-sm">{peticion.tipoIncidencia.nombre}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Solicitante</dt>
              <dd className="mt-1 text-sm">
                <EnlacePerfil persona={peticion.solicitante} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Responsable</dt>
              <dd className="mt-1 text-sm">
                {peticion.responsable ? (
                  <EnlacePerfil persona={peticion.responsable} />
                ) : (
                  <span className="text-muted-foreground">Sin asignar</span>
                )}
              </dd>
            </div>
            <CampoFecha etiqueta="Fecha de registro" fecha={peticion.fechaCreacion} />
            <CampoFecha etiqueta="Fecha objetivo" fecha={peticion.fechaVencimiento} />
            <CampoFecha etiqueta="Fecha de resolución" fecha={peticion.fechaResolucion} />
            <CampoFecha etiqueta="Fecha de cierre" fecha={peticion.fechaCierre} />
          </dl>
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <h2 className="font-semibold">Descripción</h2>
            <p className="whitespace-pre-wrap break-words text-sm">{peticion.descripcion}</p>
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <h2 className="font-semibold">Archivos adjuntos</h2>
            {peticion.adjuntos.length > 0 ? (
              <Suspense fallback={<p role="status">Cargando archivos...</p>}>
                <ListaAdjuntosDiferida folio={folio} adjuntos={peticion.adjuntos} />
              </Suspense>
            ) : (
              <p className="text-sm text-muted-foreground">No hay archivos adjuntos.</p>
            )}
          </section>

          <section className="space-y-4 rounded-lg border border-border bg-card p-4">
            <div
              className="flex gap-2 border-b border-border"
              role="tablist"
              aria-label="Actividad de la petición"
            >
              <button
                type="button"
                role="tab"
                id="pestana-comentarios"
                aria-controls="panel-comentarios"
                aria-selected={pestanaActiva === 'comentarios'}
                tabIndex={pestanaActiva === 'comentarios' ? 0 : -1}
                ref={(elemento) => {
                  pestanasRef.current[0] = elemento;
                }}
                className="border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-foreground aria-selected:text-foreground"
                onClick={() => setPestanaActiva('comentarios')}
                onKeyDown={(evento) => moverPestanaConTeclado(0, evento)}
              >
                Comentarios
              </button>
              <button
                type="button"
                role="tab"
                id="pestana-bitacora"
                aria-controls="panel-bitacora"
                aria-selected={pestanaActiva === 'bitacora'}
                tabIndex={pestanaActiva === 'bitacora' ? 0 : -1}
                ref={(elemento) => {
                  pestanasRef.current[1] = elemento;
                }}
                className="border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-foreground aria-selected:text-foreground"
                onClick={() => setPestanaActiva('bitacora')}
                onKeyDown={(evento) => moverPestanaConTeclado(1, evento)}
              >
                Bitácora
              </button>
            </div>
            {pestanaActiva === 'comentarios' ? (
              <div id="panel-comentarios" role="tabpanel" aria-labelledby="pestana-comentarios">
                {consultaComentarios.isPending ? (
                  <p className="text-sm text-muted-foreground" role="status">
                    Cargando comentarios...
                  </p>
                ) : consultaComentarios.isError ? (
                  <div className="space-y-2" role="alert">
                    <p className="text-sm text-destructive">
                      {normalizarError(consultaComentarios.error).mensaje}
                    </p>
                    <Button type="button" variant="outline" size="sm" onClick={reintentarConsulta}>
                      Reintentar
                    </Button>
                  </div>
                ) : (
                  <Suspense fallback={<p role="status">Cargando comentarios...</p>}>
                    <HiloComentariosDiferido
                      folio={folio}
                      comentarios={consultaComentarios.data}
                      puedeComentar={permisos.puedeComentar}
                    />
                  </Suspense>
                )}
              </div>
            ) : (
              <div id="panel-bitacora" role="tabpanel" aria-labelledby="pestana-bitacora">
                {consultaBitacora.isPending ? (
                  <p className="text-sm text-muted-foreground" role="status">
                    Cargando bitácora...
                  </p>
                ) : consultaBitacora.isError ? (
                  <div className="space-y-2" role="alert">
                    <p className="text-sm text-destructive">
                      {normalizarError(consultaBitacora.error).mensaje}
                    </p>
                    <Button type="button" variant="outline" size="sm" onClick={reintentarConsulta}>
                      Reintentar
                    </Button>
                  </div>
                ) : (
                  <Suspense fallback={<p role="status">Cargando bitácora...</p>}>
                    <LineaTiempoDiferida movimientos={consultaBitacora.data} />
                  </Suspense>
                )}
              </div>
            )}
          </section>

          {(permisos.puedeEvaluar || peticion.evaluacion) && (
            <Suspense fallback={<p role="status">Cargando evaluación...</p>}>
              <EvaluacionDiferida folio={folio} evaluacion={peticion.evaluacion} />
            </Suspense>
          )}
        </div>
      </div>

      {dialogoConfirmarAbierto ? (
        <Suspense fallback={null}>
          <DialogoConfirmacionDiferido
            open={dialogoConfirmarAbierto}
            onOpenChange={setDialogoConfirmarAbierto}
            titulo="Confirmar solución"
            descripcion="Al confirmar, la petición quedará cerrada."
            textoConfirmar="Sí, confirmar solución"
            cargando={mutacionConfirmar.isPending}
            onConfirmar={() => void confirmarSolucion()}
          />
        </Suspense>
      ) : null}
      {dialogoReabrirAbierto ? (
        <Suspense fallback={null}>
          <DialogoReabrirDiferido
            open={dialogoReabrirAbierto}
            folio={folio}
            onOpenChange={setDialogoReabrirAbierto}
          />
        </Suspense>
      ) : null}
    </section>
  );
}
