// Registro filtrable y exportable de acciones administrativas.
import { useMemo, useState } from 'react';
import { endOfDay, format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Download } from 'lucide-react';
import { ContenedorPagina } from '@/componentes/comunes/ContenedorPagina';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { BarraFiltros, type FiltroActivo } from '@/componentes/comunes/filtros/BarraFiltros';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { SelectorRangoFechas } from '@/componentes/comunes/SelectorRangoFechas';
import { Button } from '@/componentes/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { claves } from '@/configuracion/clavesConsulta';
import { useActividad } from '@/ganchos/administracion/useActividad';
import { useQuery } from '@tanstack/react-query';
import { listar as listarUsuarios } from '@/servicios/administracion/usuariosServicio';
import { crearCsv } from '@/utilidades/csv';
import { descargarBlob } from '@/utilidades/descargas';
import { fechaAAaaaMmDd } from '@/utilidades/fechas';
import { formatearNombreCorto } from '@/utilidades/usuario';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';
import type { AccionActividad, FiltrosActividad } from '@/tipos/sistema';
import type { DateRange } from 'react-day-picker';

const ETIQUETAS_ACCION: Record<AccionActividad, string> = {
  INICIO_SESION: 'Inicio de sesión',
  CIERRE_SESION: 'Cierre de sesión',
  INTENTO_FALLIDO: 'Intento fallido',
  CAMBIO_CONTRASENA: 'Cambio de contraseña',
  USUARIO_CREADO: 'Usuario creado',
  USUARIO_EDITADO: 'Usuario editado',
  CAMBIO_ROL: 'Cambio de rol',
  USUARIO_DESACTIVADO: 'Usuario desactivado',
  USUARIO_ACTIVADO: 'Usuario activado',
  CATALOGO_CREADO: 'Catálogo creado',
  CATALOGO_EDITADO: 'Catálogo editado',
  CATALOGO_DESACTIVADO: 'Catálogo desactivado',
  CONFIGURACION_EDITADA: 'Configuración editada',
  DIA_INHABIL_AGREGADO: 'Día inhábil agregado',
  DIA_INHABIL_ELIMINADO: 'Día inhábil eliminado',
  REPORTE_EXPORTADO: 'Reporte exportado',
  IMPORTACION_USUARIOS: 'Importación de usuarios',
};

const ACCIONES = Object.keys(ETIQUETAS_ACCION) as AccionActividad[];

function crearFiltrosIniciales(): FiltrosActividad {
  const hoy = new Date();
  return {
    desde: fechaAAaaaMmDd(subDays(hoy, 29)),
    hasta: fechaAAaaaMmDd(hoy),
    pagina: 0,
    tamano: 20,
  };
}

function rangoDeFiltros(filtros: FiltrosActividad): DateRange {
  return {
    from: filtros.desde ? new Date(`${filtros.desde}T00:00:00`) : undefined,
    to: filtros.hasta ? new Date(`${filtros.hasta}T00:00:00`) : undefined,
  };
}

export function PaginaActividad() {
  const [filtros, setFiltros] = useState<FiltrosActividad>(crearFiltrosIniciales);
  const consulta = useActividad(filtros);
  const consultaUsuarios = useQuery({
    queryKey: claves.admin.usuarios({ page: 0, size: 100 }),
    queryFn: () => listarUsuarios({ page: 0, size: 100 }),
  });
  const usuarios = useMemo(
    () => consultaUsuarios.data?.content ?? [],
    [consultaUsuarios.data?.content],
  );

  const filtrosActivos = useMemo<FiltroActivo[]>(
    () => [
      ...(filtros.desde && filtros.hasta
        ? [
            {
              clave: 'periodo',
              etiqueta: 'Periodo',
              valor: `${filtros.desde} – ${filtros.hasta}`,
              onQuitar: () =>
                setFiltros((actual) => ({
                  ...actual,
                  desde: undefined,
                  hasta: undefined,
                  pagina: 0,
                })),
            },
          ]
        : []),
      ...(filtros.usuarioId
        ? [
            {
              clave: 'usuario',
              etiqueta: 'Usuario',
              valor:
                (() => {
                  const seleccionado = usuarios.find((usuario) => usuario.id === filtros.usuarioId);
                  return seleccionado ? formatearNombreCorto(seleccionado) : undefined;
                })() ?? String(filtros.usuarioId),
              onQuitar: () =>
                setFiltros((actual) => ({ ...actual, usuarioId: undefined, pagina: 0 })),
            },
          ]
        : []),
      ...(filtros.accion
        ? [
            {
              clave: 'accion',
              etiqueta: 'Acción',
              valor: ETIQUETAS_ACCION[filtros.accion],
              onQuitar: () => setFiltros((actual) => ({ ...actual, accion: undefined, pagina: 0 })),
            },
          ]
        : []),
    ],
    [filtros, usuarios],
  );

  function exportarPagina(): void {
    const registros = consulta.data?.content ?? [];
    const filas = [
      ['Fecha y hora', 'Usuario', 'Acción', 'Detalle', 'IP'],
      ...registros.map((registro) => [
        format(new Date(registro.fecha), 'yyyy-MM-dd HH:mm:ss'),
        formatearNombreCorto(registro.usuario),
        ETIQUETAS_ACCION[registro.accion],
        registro.detalle,
        registro.ip ?? '',
      ]),
    ];
    descargarBlob(new Blob([crearCsv(filas)], { type: 'text/csv;charset=utf-8' }), 'actividad.csv');
  }

  return (
    <ContenedorPagina>
      <EncabezadoPagina
        titulo="Actividad"
        descripcion="Consulta y exporta acciones recientes de las cuentas y los catálogos."
        acciones={
          <Button
            type="button"
            variant="outline"
            onClick={exportarPagina}
            disabled={!consulta.data?.content.length}
          >
            <Download aria-hidden="true" /> Exportar página CSV
          </Button>
        }
      />
      <BarraFiltros
        filtrosActivos={filtrosActivos}
        onLimpiar={() => setFiltros({ pagina: 0, tamano: filtros.tamano })}
      >
        <div className="space-y-2">
          <label htmlFor="actividad-periodo" className="text-sm font-medium">
            Periodo
          </label>
          <SelectorRangoFechas
            id="actividad-periodo"
            value={rangoDeFiltros(filtros)}
            onChange={(rango) =>
              setFiltros((actual) => ({
                ...actual,
                desde: rango.from ? fechaAAaaaMmDd(rango.from) : undefined,
                hasta: rango.to ? fechaAAaaaMmDd(endOfDay(rango.to)) : undefined,
                pagina: 0,
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="actividad-usuario" className="text-sm font-medium">
            Usuario
          </label>
          <Select
            value={filtros.usuarioId ? String(filtros.usuarioId) : 'TODOS'}
            onValueChange={(valor) =>
              setFiltros((actual) => ({
                ...actual,
                usuarioId: valor === 'TODOS' ? undefined : Number(valor),
                pagina: 0,
              }))
            }
          >
            <SelectTrigger id="actividad-usuario">
              <SelectValue placeholder="Todos los usuarios" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos los usuarios</SelectItem>
              {usuarios.map((usuario) => (
                <SelectItem key={usuario.id} value={String(usuario.id)}>
                  {formatearNombreCorto(usuario)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label htmlFor="actividad-accion" className="text-sm font-medium">
            Tipo de acción
          </label>
          <Select
            value={filtros.accion ?? 'TODAS'}
            onValueChange={(valor) =>
              setFiltros((actual) => ({
                ...actual,
                accion: valor === 'TODAS' ? undefined : (valor as AccionActividad),
                pagina: 0,
              }))
            }
          >
            <SelectTrigger id="actividad-accion">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODAS">Todas las acciones</SelectItem>
              {ACCIONES.map((accion) => (
                <SelectItem key={accion} value={accion}>
                  {ETIQUETAS_ACCION[accion]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </BarraFiltros>

      {consulta.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Cargando actividad…
        </p>
      ) : null}
      {consulta.isError ? (
        <p role="alert" className="text-sm text-destructive">
          No fue posible cargar el registro de actividad.
        </p>
      ) : null}
      {consulta.data ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha y hora</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Detalle</TableHead>
                <TableHead className="text-center">IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consulta.data.content.map((registro) => (
                <TableRow key={registro.id}>
                  <TableCell className="whitespace-nowrap">
                    {format(new Date(registro.fecha), 'd MMM yyyy, HH:mm', { locale: es })}
                  </TableCell>
                  <TableCell title={registro.usuario.nombreCompleto} className="font-medium">
                    <EnlacePerfil persona={registro.usuario} />
                  </TableCell>
                  <TableCell>{ETIQUETAS_ACCION[registro.accion]}</TableCell>
                  <TableCell className="min-w-48">{registro.detalle}</TableCell>
                  <TableCell className="text-center tabular-nums">{registro.ip ?? '—'}</TableCell>
                </TableRow>
              ))}
              {consulta.data.content.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No hay actividad para los filtros seleccionados.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
          <PaginacionTabla
            pagina={filtros.pagina}
            tamano={filtros.tamano}
            totalElementos={consulta.data.totalElements}
            totalPaginas={consulta.data.totalPages}
            onCambiarPagina={(pagina) => setFiltros((actual) => ({ ...actual, pagina }))}
            onCambiarTamano={(tamano) => setFiltros((actual) => ({ ...actual, pagina: 0, tamano }))}
          />
        </>
      ) : null}
    </ContenedorPagina>
  );
}
