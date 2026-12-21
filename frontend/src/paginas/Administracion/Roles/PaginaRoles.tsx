// Catálogo de roles de solo Sistemas, con permisos inmutables y descripciones editables.
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Pencil, Shield } from 'lucide-react';
import { Badge } from '@/componentes/ui/badge';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import { ContenedorPagina } from '@/componentes/comunes/ContenedorPagina';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { TablaCargando } from '@/componentes/comunes/TablaCargando';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import { DropdownMenuItem } from '@/componentes/ui/dropdown-menu';
import { claves } from '@/configuracion/clavesConsulta';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { useRolesAdmin } from '@/ganchos/administracion/useRolesAdmin';
import { useAreasAdmin } from '@/ganchos/administracion/useAreasAdmin';
import { DialogoDescripcionRol } from '@/paginas/Administracion/Roles/componentes/DialogoDescripcionRol';
import { normalizarError } from '@/servicios/clienteHttp';
import type { RolAdmin } from '@/tipos/catalogos';
import { ETIQUETAS_ROL } from '@/utilidades/roles';
import { listar as listarUsuarios } from '@/servicios/administracion/usuariosServicio';

function InsigniaSiNo({ valor }: { valor: boolean }) {
  return (
    <Badge variant="outline" className="font-normal">
      {valor ? 'Sí' : 'No'}
    </Badge>
  );
}

export function PaginaRoles() {
  const consultaRoles = useRolesAdmin();
  const consultaAreas = useAreasAdmin();
  const consultaUsuarios = useQuery({
    queryKey: claves.admin.usuariosConteoRoles(),
    queryFn: async () => {
      const primera = await listarUsuarios({ page: 0, size: 100 });
      const paginas = [primera];
      for (let pagina = 1; pagina < primera.totalPages; pagina += 1) {
        paginas.push(await listarUsuarios({ page: pagina, size: 100 }));
      }
      return paginas.flatMap((pagina) => pagina.content);
    },
  });
  const [busqueda, setBusqueda] = useState('');
  const [rolSeleccionado, setRolSeleccionado] = useState<RolAdmin | null>(null);
  const roles = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es-MX');
    return (consultaRoles.data ?? []).filter((rol) =>
      `${ETIQUETAS_ROL[rol.nombre]} ${rol.descripcion}`
        .toLocaleLowerCase('es-MX')
        .includes(termino),
    );
  }, [busqueda, consultaRoles.data]);
  const usuarios = consultaUsuarios.data ?? [];
  const areas = consultaAreas.data ?? [];

  function renderAcciones(rol: RolAdmin) {
    return (
      <BotonAccionesFila etiqueta={`Acciones del rol ${ETIQUETAS_ROL[rol.nombre]}`}>
        <DropdownMenuItem onSelect={() => setRolSeleccionado(rol)}>
          <Pencil aria-hidden="true" />
          Editar
        </DropdownMenuItem>
      </BotonAccionesFila>
    );
  }

  // Los roles no se crean ni eliminan porque sus permisos y nombres son parte de la autorización del sistema.
  return (
    <ContenedorPagina>
      <EncabezadoPagina
        titulo="Roles"
        descripcion="Consulta los permisos definidos por el sistema y administra sus descripciones."
      />
      <BarraFiltros
        busqueda={{
          valor: busqueda,
          onChange: setBusqueda,
          placeholder: 'Buscar por nombre de rol',
        }}
        filtrosActivos={
          busqueda.trim()
            ? [
                {
                  clave: 'busqueda',
                  etiqueta: 'Búsqueda',
                  valor: busqueda,
                  onQuitar: () => setBusqueda(''),
                },
              ]
            : []
        }
        onLimpiar={() => setBusqueda('')}
      >
        <></>
      </BarraFiltros>
      {consultaRoles.isPending ? (
        <TablaCargando columnas={6} />
      ) : consultaRoles.isError ? (
        <EstadoError
          mensaje={normalizarError(consultaRoles.error).mensaje}
          onReintentar={() => void consultaRoles.refetch()}
        />
      ) : roles.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No hay roles que coincidan con la búsqueda.
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rol</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Área asociada</TableHead>
                  <TableHead>Usuarios</TableHead>
                  <TableHead>Atiende área</TableHead>
                  <TableHead>Alcance global</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((rol) => {
                  const area = areas.find((elemento) => elemento.id === rol.areaId);
                  const conteo = usuarios.filter((usuario) => usuario.rol.id === rol.id).length;
                  return (
                    <TableRow key={rol.id}>
                      <TableCell className="font-medium">{ETIQUETAS_ROL[rol.nombre]}</TableCell>
                      <TableCell className="max-w-sm">
                        {rol.descripcion || 'Sin descripción'}
                      </TableCell>
                      <TableCell>{area?.nombre ?? '—'}</TableCell>
                      <TableCell>
                        <Link
                          className="rounded-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          to={`/administracion/usuarios?rolId=${rol.id}`}
                        >
                          {conteo}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <InsigniaSiNo valor={rol.esAreaOperativa} />
                      </TableCell>
                      <TableCell>
                        <InsigniaSiNo valor={rol.alcanceGlobal} />
                      </TableCell>
                      <TableCell>{renderAcciones(rol)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {roles.map((rol) => {
              const area = areas.find((elemento) => elemento.id === rol.areaId);
              const conteo = usuarios.filter((usuario) => usuario.rol.id === rol.id).length;
              return (
                <li key={rol.id} className="space-y-3 rounded-md border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 font-medium">
                      <Shield className="h-4 w-4" aria-hidden="true" />
                      {ETIQUETAS_ROL[rol.nombre]}
                    </div>
                    {renderAcciones(rol)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {rol.descripcion || 'Sin descripción'}
                  </p>
                  <p className="text-sm">Área asociada: {area?.nombre ?? '—'}</p>
                  <p className="text-sm">
                    <Link
                      className="underline underline-offset-4"
                      to={`/administracion/usuarios?rolId=${rol.id}`}
                    >
                      {conteo} usuarios
                    </Link>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm">
                      Atiende área <InsigniaSiNo valor={rol.esAreaOperativa} />
                    </span>
                    <span className="text-sm">
                      Alcance global <InsigniaSiNo valor={rol.alcanceGlobal} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {consultaAreas.isError || consultaUsuarios.isError ? (
        <p className="text-sm text-muted-foreground" role="status">
          No fue posible cargar algunas áreas o conteos de usuarios.
        </p>
      ) : null}
      <DialogoDescripcionRol
        rol={rolSeleccionado}
        open={rolSeleccionado !== null}
        onOpenChange={(open) => {
          if (!open) setRolSeleccionado(null);
        }}
      />
    </ContenedorPagina>
  );
}
