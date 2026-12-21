// Administración responsiva del catálogo de prioridades y sus tiempos objetivo.
import { useMemo, useState } from 'react';
import { Gauge, Pencil } from 'lucide-react';
import { z } from 'zod';
import { useSearchParams } from 'react-router';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { EstadoVacio } from '@/componentes/comunes/EstadoVacio';
import { InsigniaEstado } from '@/componentes/comunes/InsigniaEstado';
import { MuestraColor } from '@/componentes/comunes/MuestraColor';
import { TablaCargando } from '@/componentes/comunes/TablaCargando';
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
import { usePrioridadesAdmin } from '@/ganchos/administracion/usePrioridadesAdmin';
import { normalizarError } from '@/servicios/clienteHttp';
import type { PrioridadAdmin } from '@/tipos/catalogos';
import { normalizarTextoBusqueda } from '@/utilidades/texto';
import { formatearDuracion } from '@/utilidades/tiempo';
import { DialogoPrioridad } from '@/paginas/Administracion/Prioridades/componentes/DialogoPrioridad';

const esquemaFiltrosPrioridades = z.object({
  search: z.string().max(120).optional(),
  inactivos: z.enum(['true']).optional(),
});

export function PaginaPrioridades() {
  const consulta = usePrioridadesAdmin();
  const [parametros, setParametros] = useSearchParams();
  const [prioridadSeleccionada, setPrioridadSeleccionada] = useState<PrioridadAdmin | null>(null);
  const filtrosUrl = useMemo(
    () =>
      esquemaFiltrosPrioridades.safeParse({
        search: parametros.get('search') ?? undefined,
        inactivos: parametros.get('inactivos') ?? undefined,
      }),
    [parametros],
  );
  const busqueda = filtrosUrl.success ? (filtrosUrl.data.search ?? '') : '';
  const mostrarInactivos = filtrosUrl.success && filtrosUrl.data.inactivos === 'true';

  const prioridades = useMemo(
    () => [...(consulta.data ?? [])].sort((a, b) => a.nivelOrden - b.nivelOrden),
    [consulta.data],
  );
  const prioridadesFiltradas = useMemo(() => {
    const termino = normalizarTextoBusqueda(busqueda);
    return prioridades.filter((prioridad) => {
      if (!mostrarInactivos && !prioridad.activo) {
        return false;
      }
      return normalizarTextoBusqueda(prioridad.nombre).includes(termino);
    });
  }, [busqueda, mostrarInactivos, prioridades]);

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

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Prioridades"
        descripcion="Configura los tiempos objetivo de atención de cada prioridad."
      />

      <BarraFiltros
        busqueda={{
          valor: busqueda,
          onChange: cambiarBusqueda,
          placeholder: 'Buscar prioridades',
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
          <Label htmlFor="filtro-prioridades-inactivas">Estado</Label>
          <div className="flex h-9 items-center gap-3">
            <Switch
              id="filtro-prioridades-inactivas"
              checked={mostrarInactivos}
              onCheckedChange={cambiarInactivos}
            />
            <Label htmlFor="filtro-prioridades-inactivas">Incluir prioridades inactivas</Label>
          </div>
        </div>
      </BarraFiltros>

      {consulta.isPending ? (
        <TablaCargando columnas={5} />
      ) : consulta.isError ? (
        <EstadoError
          mensaje={normalizarError(consulta.error).mensaje}
          onReintentar={() => void consulta.refetch()}
        />
      ) : prioridades.length === 0 ? (
        <EstadoVacio
          icono={Gauge}
          titulo="Aún no hay prioridades registradas"
          descripcion="Las prioridades aparecerán aquí cuando estén disponibles."
        />
      ) : prioridadesFiltradas.length === 0 ? (
        <EstadoVacio
          icono={Gauge}
          titulo="Sin resultados"
          descripcion="No hay prioridades que coincidan con los filtros seleccionados."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nivel</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Tiempo objetivo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="sticky right-0 z-10 bg-muted text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prioridadesFiltradas.map((prioridad) => (
                  <TableRow key={prioridad.id}>
                    <TableCell>{prioridad.nivelOrden}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2 font-medium">
                        <MuestraColor colorHex={prioridad.colorHex} />
                        {prioridad.nombre}
                      </span>
                    </TableCell>
                    <TableCell>{formatearDuracion(prioridad.tiempoObjetivoMinutos)}</TableCell>
                    <TableCell>
                      <InsigniaEstado activo={prioridad.activo} />
                    </TableCell>
                    <TableCell className="sticky right-0 z-[1] bg-card text-right group-hover:bg-muted/50">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPrioridadSeleccionada(prioridad)}
                      >
                        <Pencil aria-hidden="true" />
                        Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {prioridadesFiltradas.map((prioridad) => (
              <li
                className="space-y-3 rounded-md border border-border bg-card p-4"
                key={prioridad.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Nivel {prioridad.nivelOrden}</p>
                    <h2 className="flex items-center gap-2 font-medium">
                      <MuestraColor colorHex={prioridad.colorHex} />
                      {prioridad.nombre}
                    </h2>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPrioridadSeleccionada(prioridad)}
                  >
                    <Pencil aria-hidden="true" />
                    Editar
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Tiempo objetivo: {formatearDuracion(prioridad.tiempoObjetivoMinutos)}
                </p>
                <InsigniaEstado activo={prioridad.activo} />
              </li>
            ))}
          </ul>
        </>
      )}

      <DialogoPrioridad
        open={prioridadSeleccionada !== null}
        prioridad={prioridadSeleccionada}
        onOpenChange={(open) => {
          if (!open) {
            setPrioridadSeleccionada(null);
          }
        }}
      />
    </section>
  );
}
