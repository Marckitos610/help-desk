// Tablero personalizado con indicadores que entrega el backend para el usuario autenticado.
import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { AlertCircle, CheckCircle2, Star } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { Skeleton } from '@/componentes/ui/skeleton';
import { ResumenIndicadores } from '@/componentes/comunes/ResumenIndicadores';
import { DistribucionEstadosTablero } from '@/componentes/tablero/DistribucionEstadosTablero';
import { ListaPeticionesTablero } from '@/componentes/tablero/ListaPeticionesTablero';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { useResumenTablero } from '@/ganchos/tablero/useResumenTablero';
import { normalizarError } from '@/servicios/clienteHttp';

const GraficasTableroDiferidas = lazy(async () => {
  const { GraficasTablero } = await import('@/componentes/tablero/GraficasTablero');
  return { default: GraficasTablero };
});

const numero = new Intl.NumberFormat('es-MX');
const porcentaje = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const calificacion = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function obtenerSaludo(hora: number): string {
  if (hora >= 5 && hora < 12) {
    return 'Buenos días';
  }
  if (hora >= 12 && hora < 19) {
    return 'Buenas tardes';
  }
  return 'Buenas noches';
}

function formatearTiempoPromedio(horas: number): string {
  if (horas <= 0) {
    return 'Sin datos';
  }
  const totalHoras = Math.round(horas);
  const dias = Math.floor(totalHoras / 24);
  const horasRestantes = totalHoras % 24;
  if (dias === 0) {
    return `${numero.format(Math.max(1, totalHoras))} h`;
  }
  return `${numero.format(dias)} d ${numero.format(horasRestantes)} h`;
}

export function PaginaTablero() {
  const { usuario } = useAutenticacion();
  const consulta = useResumenTablero();

  if (!usuario) {
    return null;
  }

  const primerNombre = usuario.nombreCompleto.trim().split(/\s+/)[0];
  const ahora = new Date();
  const fechaActual = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(ahora);
  const titulo = `${obtenerSaludo(ahora.getHours())}, ${primerNombre}`;
  const resumen = consulta.data;

  return (
    <div className="space-y-8">
      <EncabezadoPagina titulo={titulo} descripcion={fechaActual} />

      {consulta.isPending ? (
        <div className="space-y-6" aria-busy="true">
          <p className="sr-only" role="status">
            Cargando indicadores del tablero.
          </p>
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, indice) => (
                <div
                  key={indice}
                  className={`space-y-2 border-border p-4 ${indice >= 2 ? 'border-t lg:border-t-0' : ''} ${indice % 2 === 1 ? 'border-l' : ''} ${indice % 4 === 0 ? 'lg:border-l-0' : 'lg:border-l'}`}
                >
                  <Skeleton className="h-7 w-1/3" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          </div>
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : consulta.isError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <AlertTitle>No se pudo cargar el tablero</AlertTitle>
              <AlertDescription>{normalizarError(consulta.error).mensaje}</AlertDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void consulta.refetch()}
              disabled={consulta.isFetching}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      ) : !resumen || (!resumen.solicitante && !resumen.area && !resumen.global) ? (
        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          No hay información disponible para mostrar en este momento.
        </p>
      ) : (
        <div className="space-y-10">
          {resumen.solicitante ? (
            <section className="space-y-6" aria-labelledby="mis-peticiones-titulo">
              <h2 id="mis-peticiones-titulo" className="text-base font-semibold">
                Mis peticiones
              </h2>

              {resumen.solicitante.porConfirmar > 0 ? (
                <Alert>
                  <CheckCircle2 aria-hidden="true" />
                  <div>
                    <AlertTitle>
                      Tienes {numero.format(resumen.solicitante.porConfirmar)} peticiones por
                      confirmar
                    </AlertTitle>
                    <AlertDescription>
                      <Link
                        to="/peticiones?estado=RESUELTA"
                        className="font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Revisar soluciones pendientes de confirmar
                      </Link>
                    </AlertDescription>
                  </div>
                </Alert>
              ) : null}
              {resumen.solicitante.porEvaluar > 0 ? (
                <Alert>
                  <Star aria-hidden="true" />
                  <div>
                    <AlertTitle>
                      Tienes {numero.format(resumen.solicitante.porEvaluar)} peticiones por evaluar
                    </AlertTitle>
                    <AlertDescription>
                      <Link
                        to="/peticiones?soloPorEvaluar=true"
                        className="font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Evaluar la atención recibida
                      </Link>
                    </AlertDescription>
                  </div>
                </Alert>
              ) : null}

              <ResumenIndicadores
                etiquetaGrupo="Indicadores de mis peticiones"
                indicadores={[
                  {
                    etiqueta: 'En curso',
                    valor: numero.format(resumen.solicitante.enCurso),
                    destino: '/peticiones?grupoEstado=EN_CURSO',
                    esCero: resumen.solicitante.enCurso === 0,
                  },
                  {
                    etiqueta: 'Por confirmar',
                    valor: numero.format(resumen.solicitante.porConfirmar),
                    destino: '/peticiones?estado=RESUELTA',
                    esCero: resumen.solicitante.porConfirmar === 0,
                  },
                  {
                    etiqueta: 'Por evaluar',
                    valor: numero.format(resumen.solicitante.porEvaluar),
                    destino: '/peticiones?soloPorEvaluar=true',
                    esCero: resumen.solicitante.porEvaluar === 0,
                  },
                  {
                    etiqueta: 'Resueltas este mes',
                    valor: numero.format(resumen.solicitante.resueltasMes),
                    destino: '/peticiones?grupoEstado=RESUELTAS',
                    esCero: resumen.solicitante.resueltasMes === 0,
                  },
                ]}
              />
              <ListaPeticionesTablero
                titulo="Peticiones recientes"
                peticiones={resumen.solicitante.recientes}
                mensajeVacio="No tienes peticiones recientes."
              />
            </section>
          ) : null}

          {resumen.area ? (
            <section className="space-y-6" aria-labelledby="mi-area-titulo">
              <div>
                <h2 id="mi-area-titulo" className="text-xl font-semibold">
                  Mi área: {resumen.area.areaNombre}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Peticiones dirigidas al área y plazos de atención.
                </p>
              </div>
              <ResumenIndicadores
                etiquetaGrupo="Indicadores de mi área"
                indicadores={[
                  {
                    etiqueta: 'Sin asignar',
                    valor: numero.format(resumen.area.sinAsignar),
                    destino: '/bandeja?responsable=SIN_ASIGNAR',
                    esCero: resumen.area.sinAsignar === 0,
                  },
                  {
                    etiqueta: 'Asignadas a mí',
                    valor: numero.format(resumen.area.asignadasAMi),
                    destino: '/bandeja?responsable=MIOS',
                    esCero: resumen.area.asignadasAMi === 0,
                  },
                  {
                    etiqueta: 'Próximas a vencer',
                    valor: numero.format(resumen.area.proximasAVencer),
                    destino: '/bandeja?orden=VENCIMIENTO_ASC',
                    esCero: resumen.area.proximasAVencer === 0,
                  },
                  {
                    etiqueta: 'Vencidas',
                    valor: numero.format(resumen.area.vencidas),
                    destino: '/bandeja?soloVencidas=true',
                    esCero: resumen.area.vencidas === 0,
                    destructivo: resumen.area.vencidas > 0,
                  },
                ]}
              />
              <DistribucionEstadosTablero porEstado={resumen.area.porEstado} />
              <ListaPeticionesTablero
                titulo="Requieren atención"
                peticiones={resumen.area.urgentes}
                mensajeVacio="No hay peticiones próximas a vencer ni vencidas."
              />
            </section>
          ) : null}

          {resumen.global ? (
            <section className="space-y-6" aria-labelledby="vista-general-titulo">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 id="vista-general-titulo" className="text-xl font-semibold">
                    Vista general
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Indicadores consolidados de atención.
                  </p>
                </div>
                <Button asChild variant="outline" className="w-full sm:w-auto">
                  <Link to="/reportes">Ver reportes</Link>
                </Button>
              </div>
              <ResumenIndicadores
                etiquetaGrupo="Indicadores de vista general"
                indicadores={[
                  {
                    etiqueta: 'Abiertas',
                    valor: numero.format(resumen.global.totalAbiertas),
                    destino: '/bandeja',
                    esCero: resumen.global.totalAbiertas === 0,
                  },
                  {
                    etiqueta: 'Vencidas',
                    valor: numero.format(resumen.global.vencidas),
                    destino: '/bandeja?soloVencidas=true',
                    esCero: resumen.global.vencidas === 0,
                    destructivo: resumen.global.vencidas > 0,
                  },
                  {
                    etiqueta: 'Cumplimiento del mes',
                    valor: `${porcentaje.format(resumen.global.cumplimientoMes)}%`,
                    destino: '/reportes',
                    esCero: resumen.global.cumplimientoMes === 0,
                  },
                  {
                    etiqueta: 'Tiempo promedio de resolución',
                    valor: formatearTiempoPromedio(resumen.global.tiempoPromedioResolucionHoras),
                    destino: '/reportes',
                    esCero: resumen.global.tiempoPromedioResolucionHoras <= 0,
                  },
                  {
                    etiqueta: 'Satisfacción',
                    valor: `${calificacion.format(resumen.global.satisfaccionPromedio)} de 5`,
                    destino: '/reportes',
                    esCero: resumen.global.satisfaccionPromedio <= 0,
                  },
                ]}
              />
              <Suspense
                fallback={
                  <div className="grid gap-6 xl:grid-cols-2" aria-busy="true">
                    <Skeleton className="h-96 w-full" />
                    <Skeleton className="h-96 w-full" />
                  </div>
                }
              >
                <GraficasTableroDiferidas resumen={resumen.global} />
              </Suspense>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
