// Administración paginada de tipos de incidencia con filtros persistidos en la URL.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { Plus, Tags } from 'lucide-react';
import { toast } from 'sonner';
import { DialogoConfirmacion } from '@/componentes/comunes/DialogoConfirmacion';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { EstadoVacio } from '@/componentes/comunes/EstadoVacio';
import { InsigniaEstado } from '@/componentes/comunes/InsigniaEstado';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { TablaCargando } from '@/componentes/comunes/TablaCargando';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { Switch } from '@/componentes/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { useAreasAdmin } from '@/ganchos/administracion/useAreasAdmin';
import { useCambiarEstadoTipoIncidencia } from '@/ganchos/administracion/useCambiarEstadoTipoIncidencia';
import { useTiposIncidenciaAdmin } from '@/ganchos/administracion/useTiposIncidenciaAdmin';
import { useDebounce } from '@/ganchos/useDebounce';
import { normalizarError } from '@/servicios/clienteHttp';
import type { FiltrosTiposIncidenciaAdmin, TipoIncidenciaAdmin } from '@/tipos/catalogos';
import { DialogoTipoIncidencia } from '@/paginas/Administracion/TiposIncidencia/componentes/DialogoTipoIncidencia';
import { AccionesTipoIncidencia } from '@/paginas/Administracion/TiposIncidencia/componentes/AccionesTipoIncidencia';
import { NombreAreaTipo } from '@/paginas/Administracion/TiposIncidencia/componentes/NombreAreaTipo';

const DESCRIPCION_DESACTIVACION = 'Este tipo dejará de aparecer al registrar nuevas peticiones.';
const esquemaPagina = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
const esquemaTamano = z.enum(['10', '20', '50']).transform(Number);
const esquemaArea = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive());
const esquemaBusqueda = z.string().trim().min(1).max(120);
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

function leerFiltros(parametros: URLSearchParams): {
  filtros: FiltrosTiposIncidenciaAdmin;
  busqueda: string;
  areaId: number | null;
  mostrarInactivos: boolean;
} {
  const busqueda = leerParametro(parametros, 'search', esquemaBusqueda) ?? '';
  const areaId = leerParametro(parametros, 'areaId', esquemaArea);
  const mostrarInactivos = Boolean(leerParametro(parametros, 'inactivos', esquemaBooleano));

  return {
    filtros: {
      page: leerParametro(parametros, 'page', esquemaPagina) ?? 0,
      size: leerParametro(parametros, 'size', esquemaTamano) ?? 10,
      ...(busqueda ? { search: busqueda } : {}),
      ...(areaId ? { areaId } : {}),
      ...(!mostrarInactivos ? { activo: true } : {}),
    },
    busqueda,
    areaId: areaId ?? null,
    mostrarInactivos,
  };
}

export function PaginaTiposIncidencia() {
  const [parametros, setParametros] = useSearchParams();
  const {
    filtros,
    busqueda: busquedaUrl,
    areaId,
    mostrarInactivos,
  } = useMemo(() => leerFiltros(parametros), [parametros]);
  const [busqueda, setBusqueda] = useState(busquedaUrl);
  const [busquedaUrlAnterior, setBusquedaUrlAnterior] = useState(busquedaUrl);
  if (busquedaUrl !== busquedaUrlAnterior) {
    setBusquedaUrlAnterior(busquedaUrl);
    setBusqueda(busquedaUrl);
  }
  const busquedaDebounceada = useDebounce(busqueda, 300);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [tipoEnEdicion, setTipoEnEdicion] = useState<TipoIncidenciaAdmin | null>(null);
  const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoIncidenciaAdmin | null>(null);
  const consultaAreas = useAreasAdmin();
  const consultaTipos = useTiposIncidenciaAdmin(filtros);
  const cambiarEstado = useCambiarEstadoTipoIncidencia();
  const respuesta = consultaTipos.data;
  const tipos = respuesta?.content ?? [];
  const areaPorId = useMemo(
    () => new Map((consultaAreas.data ?? []).map((area) => [area.id, area])),
    [consultaAreas.data],
  );
  const filtrosActivos = Boolean(busquedaUrl || areaId || mostrarInactivos);

  useEffect(() => {
    const termino = busquedaDebounceada.trim();
    if (termino === busquedaUrl) {
      return;
    }
    const siguientes = new URLSearchParams(parametros);
    if (termino && esquemaBusqueda.safeParse(termino).success) {
      siguientes.set('search', termino);
    } else {
      siguientes.delete('search');
    }
    siguientes.delete('page');
    setParametros(siguientes);
  }, [busquedaDebounceada, busquedaUrl, parametros, setParametros]);

  useEffect(() => {
    if (
      filtros.page > 0 &&
      respuesta &&
      !consultaTipos.isFetching &&
      !consultaTipos.isPlaceholderData &&
      respuesta.content.length === 0
    ) {
      const siguientes = new URLSearchParams(parametros);
      siguientes.set('page', String(filtros.page - 1));
      setParametros(siguientes);
    }
  }, [
    consultaTipos.isFetching,
    consultaTipos.isPlaceholderData,
    filtros.page,
    parametros,
    respuesta,
    setParametros,
  ]);

  function actualizarParametros(actualizar: (siguientes: URLSearchParams) => void): void {
    const siguientes = new URLSearchParams(parametros);
    actualizar(siguientes);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function abrirCreacion(): void {
    setTipoEnEdicion(null);
    setDialogoAbierto(true);
  }

  function abrirEdicion(tipo: TipoIncidenciaAdmin): void {
    setTipoEnEdicion(tipo);
    setDialogoAbierto(true);
  }

  async function confirmarCambioEstado(): Promise<void> {
    if (!tipoSeleccionado) {
      return;
    }
    try {
      await cambiarEstado.mutateAsync({
        id: tipoSeleccionado.id,
        areaId: tipoSeleccionado.areaId,
        solicitud: { activo: !tipoSeleccionado.activo },
      });
      toast.success(
        tipoSeleccionado.activo ? 'Tipo de incidencia desactivado' : 'Tipo de incidencia activado',
      );
      setTipoSeleccionado(null);
    } catch (error: unknown) {
      toast.error(normalizarError(error).mensaje);
    }
  }

  const errorConsulta = consultaTipos.isError ? consultaTipos.error : consultaAreas.error;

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

  const filaTipos = (tipo: TipoIncidenciaAdmin) => (
    <TableRow key={tipo.id}>
      <TableCell className="font-medium">{tipo.nombre}</TableCell>
      <TableCell>
        <NombreAreaTipo area={areaPorId.get(tipo.areaId)} />
      </TableCell>
      <TableCell>
        <span className="block max-w-[28rem] truncate" title={tipo.descripcion}>
          {tipo.descripcion}
        </span>
      </TableCell>
      <TableCell>
        <InsigniaEstado activo={tipo.activo} />
      </TableCell>
      <TableCell className="sticky right-0 z-[1] bg-card text-right group-hover:bg-muted/50">
        <AccionesTipoIncidencia
          tipo={tipo}
          onEditar={abrirEdicion}
          onCambiarEstado={setTipoSeleccionado}
        />
      </TableCell>
    </TableRow>
  );

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Tipos de incidencia"
        descripcion="Define qué tipos de reporte o solicitud atiende cada área."
        acciones={
          <Button type="button" className="w-full sm:w-auto" onClick={abrirCreacion}>
            <Plus aria-hidden="true" />
            Nuevo tipo
          </Button>
        }
      />

      <BarraFiltros
        busqueda={{
          valor: busqueda,
          onChange: setBusqueda,
          placeholder: 'Buscar tipos de incidencia',
        }}
        filtrosActivos={[
          ...(busquedaUrl
            ? [
                {
                  clave: 'search',
                  etiqueta: 'Búsqueda',
                  valor: busquedaUrl,
                  onQuitar: () => {
                    setBusqueda('');
                    actualizarParametros((siguientes) => siguientes.delete('search'));
                  },
                },
              ]
            : []),
          ...(areaId !== null
            ? [
                {
                  clave: 'areaId',
                  etiqueta: 'Área',
                  valor: areaPorId.get(areaId)?.nombre ?? `Área ${areaId}`,
                  onQuitar: () => actualizarParametros((siguientes) => siguientes.delete('areaId')),
                },
              ]
            : []),
          ...(mostrarInactivos
            ? [
                {
                  clave: 'inactivos',
                  etiqueta: 'Estado',
                  valor: 'Incluye inactivos',
                  onQuitar: () =>
                    actualizarParametros((siguientes) => siguientes.delete('inactivos')),
                },
              ]
            : []),
        ]}
        onLimpiar={() => {
          setBusqueda('');
          setParametros(new URLSearchParams());
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="filtro-tipo-area">Área</Label>
          <SelectorArea
            id="filtro-tipo-area"
            soloActivas={false}
            incluirTodas
            value={areaId}
            onChange={(seleccionada) =>
              actualizarParametros((siguientes) => {
                if (seleccionada === null) {
                  siguientes.delete('areaId');
                } else {
                  siguientes.set('areaId', String(seleccionada));
                }
              })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mostrar-inactivos-tipos">Estado</Label>
          <div className="flex h-9 items-center gap-3">
            <Switch
              id="mostrar-inactivos-tipos"
              checked={mostrarInactivos}
              onCheckedChange={(mostrar) =>
                actualizarParametros((siguientes) => {
                  if (mostrar) siguientes.set('inactivos', 'true');
                  else siguientes.delete('inactivos');
                })
              }
            />
            <Label htmlFor="mostrar-inactivos-tipos">Incluir tipos inactivos</Label>
          </div>
        </div>
      </BarraFiltros>

      {consultaTipos.isPending || consultaAreas.isPending ? (
        <TablaCargando columnas={5} />
      ) : consultaTipos.isError || consultaAreas.isError ? (
        <EstadoError
          mensaje={normalizarError(errorConsulta).mensaje}
          onReintentar={() => {
            void consultaTipos.refetch();
            void consultaAreas.refetch();
          }}
        />
      ) : !respuesta || respuesta.totalElements === 0 ? (
        <EstadoVacio
          icono={Tags}
          titulo={filtrosActivos ? 'Sin resultados' : 'Aún no hay tipos de incidencia'}
          descripcion={
            filtrosActivos
              ? 'No hay tipos de incidencia que coincidan con los filtros seleccionados.'
              : 'Registra tipos para identificar las peticiones atendidas por cada área.'
          }
          accion={
            filtrosActivos ? undefined : (
              <Button type="button" variant="outline" onClick={abrirCreacion}>
                <Plus aria-hidden="true" />
                Nuevo tipo
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4" aria-busy={consultaTipos.isFetching}>
          <div className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="sticky right-0 z-10 w-16 bg-muted text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>{tipos.map(filaTipos)}</TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {tipos.map((tipo) => (
              <li className="space-y-3 rounded-md border border-border bg-card p-4" key={tipo.id}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-medium">{tipo.nombre}</h2>
                  <AccionesTipoIncidencia
                    tipo={tipo}
                    onEditar={abrirEdicion}
                    onCambiarEstado={setTipoSeleccionado}
                  />
                </div>
                <NombreAreaTipo area={areaPorId.get(tipo.areaId)} />
                <p className="text-sm text-muted-foreground">{tipo.descripcion}</p>
                <InsigniaEstado activo={tipo.activo} />
              </li>
            ))}
          </ul>

          <PaginacionTabla
            pagina={filtros.page}
            tamano={filtros.size}
            totalElementos={respuesta.totalElements}
            totalPaginas={respuesta.totalPages}
            onCambiarPagina={cambiarPagina}
            onCambiarTamano={cambiarTamano}
          />
        </div>
      )}

      <DialogoTipoIncidencia
        open={dialogoAbierto}
        tipo={tipoEnEdicion}
        areaActual={tipoEnEdicion ? (areaPorId.get(tipoEnEdicion.areaId) ?? null) : null}
        onOpenChange={setDialogoAbierto}
      />
      <DialogoConfirmacion
        open={tipoSeleccionado !== null}
        onOpenChange={(open) => {
          if (!open) {
            setTipoSeleccionado(null);
          }
        }}
        titulo={
          tipoSeleccionado?.activo
            ? '¿Desactivar el tipo de incidencia?'
            : '¿Activar el tipo de incidencia?'
        }
        descripcion={
          tipoSeleccionado?.activo
            ? DESCRIPCION_DESACTIVACION
            : 'Este tipo volverá a aparecer al registrar nuevas peticiones.'
        }
        textoConfirmar={tipoSeleccionado?.activo ? 'Desactivar' : 'Activar'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
      />
    </section>
  );
}
