import { useMemo, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { ElementoNotificacion } from '@/componentes/notificaciones/ElementoNotificacion';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { Button } from '@/componentes/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { Skeleton } from '@/componentes/ui/skeleton';
import { claves } from '@/configuracion/clavesConsulta';
import {
  TIPOS_NOTIFICACION,
  CONFIGURACION_TIPO_NOTIFICACION,
} from '@/configuracion/tiposNotificacion';
import { useMarcarTodasLeidas } from '@/ganchos/notificaciones/useMarcarTodasLeidas';
import { useNotificaciones } from '@/ganchos/notificaciones/useNotificaciones';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { normalizarError } from '@/servicios/clienteHttp';
import { obtenerConteo } from '@/servicios/notificaciones/notificacionesServicio';
import type { FiltrosNotificaciones, TipoNotificacion } from '@/tipos/notificaciones';

const esquemaPagina = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
const esquemaTamano = z.enum(['10', '20', '50']).transform(Number);
const esquemaBooleano = z.literal('true');
const esquemaTipo = z.enum(TIPOS_NOTIFICACION);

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

function leerFiltros(parametros: URLSearchParams): FiltrosNotificaciones {
  const soloNoLeidas = leerParametro(parametros, 'soloNoLeidas', esquemaBooleano);
  const tipo = leerParametro(parametros, 'tipo', esquemaTipo);
  return {
    page: leerParametro(parametros, 'page', esquemaPagina) ?? 0,
    size: leerParametro(parametros, 'size', esquemaTamano) ?? 10,
    ...(soloNoLeidas ? { soloNoLeidas: true } : {}),
    ...(tipo ? { tipo } : {}),
  };
}

export function PaginaNotificaciones() {
  const [parametros, setParametros] = useSearchParams();
  const filtros = useMemo(() => leerFiltros(parametros), [parametros]);
  const { estado } = useAutenticacion();
  const consultaConteo = useQuery({
    queryKey: claves.notificaciones.conteo(),
    queryFn: obtenerConteo,
    enabled: estado === 'autenticado',
  });
  const consulta = useNotificaciones(filtros);
  const marcarTodas = useMarcarTodasLeidas();
  const pestana = filtros.soloNoLeidas ? 'no-leidas' : 'todas';

  function actualizarParametros(actualizar: (siguientes: URLSearchParams) => void): void {
    const siguientes = new URLSearchParams(parametros);
    actualizar(siguientes);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function manejarPestana(valor: string): void {
    actualizarParametros((siguientes) => {
      if (valor === 'no-leidas') {
        siguientes.set('soloNoLeidas', 'true');
      } else {
        siguientes.delete('soloNoLeidas');
      }
    });
  }

  function manejarTeclasPestana(evento: KeyboardEvent<HTMLButtonElement>): void {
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
    if (siguiente?.value) {
      manejarPestana(siguiente.value);
    }
  }

  function manejarMarcarTodas(): void {
    marcarTodas.mutate(undefined, {
      onSuccess: () => toast.success('Notificaciones marcadas como leídas'),
      onError: (error) => toast.error(normalizarError(error).mensaje),
    });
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

  const notificaciones = consulta.data?.content ?? [];
  const total = consulta.data?.totalElements ?? 0;
  const textoVacio = filtros.soloNoLeidas
    ? 'Estás al día'
    : filtros.tipo
      ? 'Ninguna notificación coincide con el tipo seleccionado'
      : 'No tienes notificaciones';

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Notificaciones"
        descripcion="Avisos sobre tus peticiones y las de tu área."
        acciones={
          <Button
            type="button"
            variant="outline"
            disabled={(consultaConteo.data ?? 0) === 0 || marcarTodas.isPending}
            onClick={manejarMarcarTodas}
          >
            <CheckCheck aria-hidden="true" />
            Marcar todas como leídas
          </Button>
        }
      />

      <div
        className="inline-flex w-fit rounded-md bg-muted p-1"
        role="tablist"
        aria-label="Filtrar notificaciones"
      >
        <Button
          id="tab-todas-notificaciones"
          type="button"
          role="tab"
          value="todas"
          aria-selected={pestana === 'todas'}
          aria-controls="panel-lista-notificaciones"
          tabIndex={pestana === 'todas' ? 0 : -1}
          variant={pestana === 'todas' ? 'default' : 'ghost'}
          onClick={() => manejarPestana('todas')}
          onKeyDown={manejarTeclasPestana}
        >
          Todas
        </Button>
        <Button
          id="tab-no-leidas-notificaciones"
          type="button"
          role="tab"
          value="no-leidas"
          aria-selected={pestana === 'no-leidas'}
          aria-controls="panel-lista-notificaciones"
          tabIndex={pestana === 'no-leidas' ? 0 : -1}
          variant={pestana === 'no-leidas' ? 'default' : 'ghost'}
          onClick={() => manejarPestana('no-leidas')}
          onKeyDown={manejarTeclasPestana}
        >
          No leídas ({consultaConteo.data ?? 0})
        </Button>
      </div>
      <BarraFiltros
        filtrosActivos={[
          ...(filtros.tipo
            ? [
                {
                  clave: 'tipo',
                  etiqueta: 'Tipo',
                  valor: CONFIGURACION_TIPO_NOTIFICACION[filtros.tipo].etiqueta,
                  onQuitar: () => actualizarParametros((siguientes) => siguientes.delete('tipo')),
                },
              ]
            : []),
          ...(filtros.soloNoLeidas
            ? [
                {
                  clave: 'soloNoLeidas',
                  etiqueta: 'Estado',
                  valor: 'No leídas',
                  onQuitar: () => manejarPestana('todas'),
                },
              ]
            : []),
        ]}
        onLimpiar={() =>
          actualizarParametros((siguientes) => {
            siguientes.delete('soloNoLeidas');
            siguientes.delete('tipo');
          })
        }
      >
        <div className="space-y-2">
          <label htmlFor="filtro-tipo-notificacion" className="text-sm font-medium">
            Tipo de notificación
          </label>
          <Select
            value={filtros.tipo ?? 'TODOS'}
            onValueChange={(valor) =>
              actualizarParametros((siguientes) => {
                if (valor === 'TODOS') {
                  siguientes.delete('tipo');
                } else {
                  siguientes.set('tipo', valor);
                }
              })
            }
          >
            <SelectTrigger id="filtro-tipo-notificacion" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos los tipos</SelectItem>
              {TIPOS_NOTIFICACION.map((tipo: TipoNotificacion) => (
                <SelectItem key={tipo} value={tipo}>
                  {CONFIGURACION_TIPO_NOTIFICACION[tipo].etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </BarraFiltros>

      <div
        id="panel-lista-notificaciones"
        role="tabpanel"
        aria-labelledby={
          pestana === 'todas' ? 'tab-todas-notificaciones' : 'tab-no-leidas-notificaciones'
        }
      >
        {consulta.isPending ? (
          <ul className="space-y-3" aria-label="Cargando notificaciones">
            {Array.from({ length: 5 }, (_, indice) => (
              <li className="space-y-2 rounded-md border border-border p-4" key={indice}>
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-1/3" />
              </li>
            ))}
          </ul>
        ) : consulta.isError ? (
          <EstadoError
            mensaje={normalizarError(consulta.error).mensaje}
            onReintentar={() => void consulta.refetch()}
          />
        ) : notificaciones.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-8 text-center text-muted-foreground">
            {textoVacio}
          </p>
        ) : (
          <>
            <ul
              className="w-full divide-y divide-border overflow-hidden rounded-md border border-border bg-card"
              aria-busy={consulta.isFetching}
            >
              {notificaciones.map((notificacion) => (
                <ElementoNotificacion key={notificacion.id} notificacion={notificacion} />
              ))}
            </ul>
            <PaginacionTabla
              pagina={filtros.page}
              tamano={filtros.size}
              totalElementos={total}
              totalPaginas={consulta.data?.totalPages ?? 0}
              onCambiarPagina={cambiarPagina}
              onCambiarTamano={cambiarTamano}
            />
          </>
        )}
      </div>
    </section>
  );
}
