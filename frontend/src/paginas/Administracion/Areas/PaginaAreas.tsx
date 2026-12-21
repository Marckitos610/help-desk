// Administración responsiva del catálogo de áreas con búsqueda y cambios de estado lógico.
import { useMemo, useState } from 'react';
import { Building2, Pencil, Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { useSearchParams } from 'react-router';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import { DialogoConfirmacion } from '@/componentes/comunes/DialogoConfirmacion';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { EstadoVacio } from '@/componentes/comunes/EstadoVacio';
import { InsigniaEstado } from '@/componentes/comunes/InsigniaEstado';
import { TablaCargando } from '@/componentes/comunes/TablaCargando';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { Switch } from '@/componentes/ui/switch';
import { DropdownMenuItem } from '@/componentes/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { useCambiarEstadoArea } from '@/ganchos/administracion/useCambiarEstadoArea';
import { useAreasAdmin } from '@/ganchos/administracion/useAreasAdmin';
import { normalizarError } from '@/servicios/clienteHttp';
import type { AreaAdmin } from '@/tipos/catalogos';
import { normalizarTextoBusqueda } from '@/utilidades/texto';
import { DialogoArea } from '@/paginas/Administracion/Areas/componentes/DialogoArea';

const DESCRIPCION_DESACTIVACION =
  'El área dejará de aparecer al registrar nuevas peticiones. Las peticiones existentes no se modifican.';
const AREAS_VACIAS: AreaAdmin[] = [];
const esquemaFiltrosAreas = z.object({
  search: z.string().max(120).optional(),
  inactivos: z.enum(['true']).optional(),
});

export function PaginaAreas() {
  const consulta = useAreasAdmin();
  const cambiarEstado = useCambiarEstadoArea();
  const [parametros, setParametros] = useSearchParams();
  const [dialogoAreaAbierto, setDialogoAreaAbierto] = useState(false);
  const [areaEnEdicion, setAreaEnEdicion] = useState<AreaAdmin | null>(null);
  const [areaSeleccionada, setAreaSeleccionada] = useState<AreaAdmin | null>(null);
  const resultadoFiltros = useMemo(
    () =>
      esquemaFiltrosAreas.safeParse({
        search: parametros.get('search') ?? undefined,
        inactivos: parametros.get('inactivos') ?? undefined,
      }),
    [parametros],
  );
  const busqueda = resultadoFiltros.success ? (resultadoFiltros.data.search ?? '') : '';
  const mostrarInactivos = resultadoFiltros.success && resultadoFiltros.data.inactivos === 'true';

  const areas = consulta.data ?? AREAS_VACIAS;
  const areasFiltradas = useMemo(() => {
    const termino = normalizarTextoBusqueda(busqueda);
    return areas.filter((area) => {
      if (!mostrarInactivos && !area.activo) {
        return false;
      }
      const contenido = normalizarTextoBusqueda(`${area.nombre} ${area.descripcion}`);
      return contenido.includes(termino);
    });
  }, [areas, busqueda, mostrarInactivos]);

  function cambiarBusqueda(valor: string): void {
    const siguientes = new URLSearchParams(parametros);
    if (valor) siguientes.set('search', valor);
    else siguientes.delete('search');
    setParametros(siguientes, { replace: true });
  }

  function cambiarInactivos(mostrar: boolean): void {
    const siguientes = new URLSearchParams(parametros);
    if (mostrar) siguientes.set('inactivos', 'true');
    else siguientes.delete('inactivos');
    setParametros(siguientes, { replace: true });
  }

  function abrirCreacion(): void {
    setAreaEnEdicion(null);
    setDialogoAreaAbierto(true);
  }

  function abrirEdicion(area: AreaAdmin): void {
    setAreaEnEdicion(area);
    setDialogoAreaAbierto(true);
  }

  async function confirmarCambioEstado(): Promise<void> {
    if (!areaSeleccionada) {
      return;
    }
    try {
      await cambiarEstado.mutateAsync({
        id: areaSeleccionada.id,
        solicitud: { activo: !areaSeleccionada.activo },
      });
      toast.success(areaSeleccionada.activo ? 'Área desactivada' : 'Área activada');
      setAreaSeleccionada(null);
    } catch (error: unknown) {
      toast.error(normalizarError(error).mensaje);
    }
  }

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Áreas de atención"
        descripcion="Administra las áreas a las que se dirigen las peticiones."
        acciones={
          <Button type="button" className="w-full sm:w-auto" onClick={abrirCreacion}>
            <Plus aria-hidden="true" />
            Nueva área
          </Button>
        }
      />

      <BarraFiltros
        busqueda={{
          valor: busqueda,
          onChange: cambiarBusqueda,
          placeholder: 'Buscar áreas',
        }}
        filtrosActivos={[
          ...(busqueda
            ? [
                {
                  clave: 'search',
                  etiqueta: 'Búsqueda',
                  valor: busqueda,
                  onQuitar: () => cambiarBusqueda(''),
                },
              ]
            : []),
          ...(mostrarInactivos
            ? [
                {
                  clave: 'inactivos',
                  etiqueta: 'Estado',
                  valor: 'Incluye inactivas',
                  onQuitar: () => cambiarInactivos(false),
                },
              ]
            : []),
        ]}
        onLimpiar={() => setParametros(new URLSearchParams(), { replace: true })}
      >
        <div className="space-y-2">
          <Label htmlFor="filtro-areas-inactivas">Estado</Label>
          <div className="flex h-9 items-center gap-3">
            <Switch
              id="filtro-areas-inactivas"
              checked={mostrarInactivos}
              onCheckedChange={cambiarInactivos}
            />
            <Label htmlFor="filtro-areas-inactivas">Incluir áreas inactivas</Label>
          </div>
        </div>
      </BarraFiltros>

      {consulta.isPending ? (
        <TablaCargando columnas={4} />
      ) : consulta.isError ? (
        <EstadoError
          mensaje={normalizarError(consulta.error).mensaje}
          onReintentar={() => void consulta.refetch()}
        />
      ) : areas.length === 0 ? (
        <EstadoVacio
          icono={Building2}
          titulo="Aún no hay áreas registradas"
          descripcion="Registra un área para organizar las peticiones de atención."
          accion={
            <Button type="button" variant="outline" onClick={abrirCreacion}>
              <Plus aria-hidden="true" />
              Nueva área
            </Button>
          }
        />
      ) : areasFiltradas.length === 0 ? (
        <EstadoVacio
          icono={Building2}
          titulo="Sin resultados"
          descripcion="No hay áreas que coincidan con los filtros seleccionados."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="sticky right-0 z-10 w-16 bg-muted text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {areasFiltradas.map((area) => (
                  <TableRow key={area.id}>
                    <TableCell className="font-medium">{area.nombre}</TableCell>
                    <TableCell>
                      <span className="block max-w-[32rem] truncate" title={area.descripcion}>
                        {area.descripcion}
                      </span>
                    </TableCell>
                    <TableCell>
                      <InsigniaEstado activo={area.activo} />
                    </TableCell>
                    <TableCell className="sticky right-0 z-[1] bg-card text-right group-hover:bg-muted/50">
                      <AccionesArea
                        area={area}
                        onEditar={abrirEdicion}
                        onCambiarEstado={setAreaSeleccionada}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {areasFiltradas.map((area) => (
              <li className="space-y-3 rounded-md border border-border bg-card p-4" key={area.id}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-medium">{area.nombre}</h2>
                  <AccionesArea
                    area={area}
                    onEditar={abrirEdicion}
                    onCambiarEstado={setAreaSeleccionada}
                  />
                </div>
                <p className="text-sm text-muted-foreground">{area.descripcion}</p>
                <InsigniaEstado activo={area.activo} />
              </li>
            ))}
          </ul>
        </>
      )}

      <DialogoArea
        open={dialogoAreaAbierto}
        area={areaEnEdicion}
        onOpenChange={setDialogoAreaAbierto}
      />
      <DialogoConfirmacion
        open={areaSeleccionada !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAreaSeleccionada(null);
          }
        }}
        titulo={areaSeleccionada?.activo ? '¿Desactivar el área?' : '¿Activar el área?'}
        descripcion={
          areaSeleccionada?.activo
            ? DESCRIPCION_DESACTIVACION
            : 'El área aparecerá al registrar nuevas peticiones.'
        }
        textoConfirmar={areaSeleccionada?.activo ? 'Desactivar' : 'Activar'}
        varianteDestructiva={areaSeleccionada?.activo}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
      />
    </section>
  );
}

interface PropiedadesAccionesArea {
  area: AreaAdmin;
  onEditar: (area: AreaAdmin) => void;
  onCambiarEstado: (area: AreaAdmin) => void;
}

function AccionesArea({ area, onEditar, onCambiarEstado }: PropiedadesAccionesArea) {
  return (
    <BotonAccionesFila etiqueta={`Acciones de ${area.nombre}`}>
      <DropdownMenuItem onSelect={() => onEditar(area)}>
        <Pencil aria-hidden="true" />
        Editar
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onCambiarEstado(area)}>
        <Power aria-hidden="true" />
        {area.activo ? 'Desactivar' : 'Activar'}
      </DropdownMenuItem>
    </BotonAccionesFila>
  );
}
