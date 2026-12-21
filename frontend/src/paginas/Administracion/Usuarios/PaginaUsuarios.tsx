// Administración de usuarios con filtros aplicados por el servidor y paginación base cero.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { FileUp, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/componentes/ui/avatar';
import { Button } from '@/componentes/ui/button';
import { DialogoConfirmacion } from '@/componentes/comunes/DialogoConfirmacion';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { EstadoVacio } from '@/componentes/comunes/EstadoVacio';
import { InsigniaEstado } from '@/componentes/comunes/InsigniaEstado';
import { PaginacionTabla } from '@/componentes/comunes/PaginacionTabla';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { TablaCargando } from '@/componentes/comunes/TablaCargando';
import { BarraFiltros } from '@/componentes/comunes/filtros/BarraFiltros';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';
import { Label } from '@/componentes/ui/label';
import { Switch } from '@/componentes/ui/switch';
import { useCambiarEstadoUsuario } from '@/ganchos/administracion/useCambiarEstadoUsuario';
import { useRolesAdmin } from '@/ganchos/administracion/useRolesAdmin';
import { useUsuariosAdmin } from '@/ganchos/administracion/useUsuariosAdmin';
import { useDebounce } from '@/ganchos/useDebounce';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { normalizarError } from '@/servicios/clienteHttp';
import type { UsuarioAdmin, FiltrosUsuariosApi } from '@/tipos/usuarios';
import { ETIQUETAS_ROL } from '@/utilidades/roles';
import { nombreCortoPersona } from '@/utilidades/usuario';
import { AccionesUsuario } from '@/paginas/Administracion/Usuarios/componentes/AccionesUsuario';
import { DialogoUsuario } from '@/paginas/Administracion/Usuarios/componentes/DialogoUsuario';
import { DialogoImportarUsuariosCsv } from '@/paginas/Administracion/Usuarios/componentes/DialogoImportarUsuariosCsv';

const DESCRIPCION_DESACTIVACION =
  'El usuario no podrá iniciar sesión. Sus peticiones y su historial se conservan.';
const esquemaIdUrl = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive());
const esquemaPaginaUrl = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
const esquemaFiltrosUsuarios = z.object({
  page: esquemaPaginaUrl.optional(),
  size: z.enum(['10', '20', '50']).transform(Number).optional(),
  search: z.string().max(120).optional(),
  rolId: esquemaIdUrl.optional(),
  areaId: esquemaIdUrl.optional(),
  inactivos: z.literal('true').optional(),
});

function obtenerIniciales(nombreCompleto: string): string {
  return nombreCompleto
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toLocaleUpperCase() ?? '')
    .join('');
}

export function PaginaUsuarios() {
  const { usuario: usuarioActual } = useAutenticacion();
  const [parametros, setParametros] = useSearchParams();
  const resultadoFiltros = useMemo(
    () =>
      esquemaFiltrosUsuarios.safeParse({
        page: parametros.get('page') ?? undefined,
        size: parametros.get('size') ?? undefined,
        search: parametros.get('search') ?? undefined,
        rolId: parametros.get('rolId') ?? undefined,
        areaId: parametros.get('areaId') ?? undefined,
        inactivos: parametros.get('inactivos') ?? undefined,
      }),
    [parametros],
  );
  const filtrosUrl = resultadoFiltros.success ? resultadoFiltros.data : {};
  const pagina = filtrosUrl.page ?? 0;
  const tamano = filtrosUrl.size ?? 10;
  const busqueda = filtrosUrl.search ?? '';
  const busquedaDebounceada = useDebounce(busqueda, 300);
  const rolFiltro = filtrosUrl.rolId ?? null;
  const areaFiltro = filtrosUrl.areaId ?? null;
  const mostrarInactivos = filtrosUrl.inactivos === 'true';
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [importacionAbierta, setImportacionAbierta] = useState(false);
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState<UsuarioAdmin | null>(null);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<UsuarioAdmin | null>(null);
  const consultaRoles = useRolesAdmin();
  const cambioEstado = useCambiarEstadoUsuario();

  useEffect(() => {
    if (!resultadoFiltros.success) {
      setParametros(new URLSearchParams(), { replace: true });
    }
  }, [resultadoFiltros.success, setParametros]);

  const filtros = useMemo<FiltrosUsuariosApi>(
    () => ({
      page: pagina,
      size: tamano,
      ...(busquedaDebounceada.trim() ? { search: busquedaDebounceada.trim() } : {}),
      ...(rolFiltro !== null ? { rolId: rolFiltro } : {}),
      ...(areaFiltro !== null ? { areaId: areaFiltro } : {}),
      ...(!mostrarInactivos ? { activo: true } : {}),
    }),
    [areaFiltro, busquedaDebounceada, mostrarInactivos, pagina, rolFiltro, tamano],
  );
  const consultaUsuarios = useUsuariosAdmin(filtros);
  const paginaUsuarios = consultaUsuarios.data;
  const usuarios = paginaUsuarios?.content ?? [];
  const filtrosAplicados = Boolean(busqueda.trim() || rolFiltro !== null || areaFiltro !== null);

  function actualizarParametros(actualizar: (siguientes: URLSearchParams) => void): void {
    const siguientes = new URLSearchParams(parametros);
    actualizar(siguientes);
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function cambiarBusqueda(valor: string): void {
    const siguientes = new URLSearchParams(parametros);
    if (valor) siguientes.set('search', valor);
    else siguientes.delete('search');
    siguientes.delete('page');
    setParametros(siguientes);
  }

  function limpiarFiltros(): void {
    const siguientes = new URLSearchParams(parametros);
    for (const clave of ['search', 'rolId', 'areaId', 'inactivos', 'page']) {
      siguientes.delete(clave);
    }
    setParametros(siguientes);
  }

  function abrirCreacion(): void {
    setUsuarioEnEdicion(null);
    setDialogoAbierto(true);
  }

  function abrirEdicion(usuario: UsuarioAdmin): void {
    setUsuarioEnEdicion(usuario);
    setDialogoAbierto(true);
  }

  async function confirmarCambioEstado(): Promise<void> {
    if (!usuarioSeleccionado) {
      return;
    }
    try {
      await cambioEstado.mutateAsync({
        id: usuarioSeleccionado.id,
        solicitud: { activo: !usuarioSeleccionado.activo },
      });
      toast.success(usuarioSeleccionado.activo ? 'Usuario desactivado' : 'Usuario activado');
      setUsuarioSeleccionado(null);
    } catch (error: unknown) {
      toast.error(normalizarError(error).mensaje);
    }
  }

  function renderAcciones(usuario: UsuarioAdmin) {
    // El backend también debe impedirlo.
    return (
      <AccionesUsuario
        usuario={usuario}
        esUsuarioActual={
          usuario.id === usuarioActual?.id || usuario.correo === usuarioActual?.correo
        }
        onEditar={abrirEdicion}
        onCambiarEstado={setUsuarioSeleccionado}
      />
    );
  }

  const errorConsulta = consultaUsuarios.error;

  return (
    <section className="space-y-6">
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Administra las cuentas y los roles de la comunidad de la empresa."
        acciones={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setImportacionAbierta(true)}
            >
              <FileUp aria-hidden="true" /> Importar CSV
            </Button>
            <Button type="button" className="w-full sm:w-auto" onClick={abrirCreacion}>
              <Plus aria-hidden="true" /> Nuevo usuario
            </Button>
          </div>
        }
      />

      <BarraFiltros
        busqueda={{ valor: busqueda, onChange: cambiarBusqueda, placeholder: 'Buscar usuarios' }}
        filtrosActivos={[
          ...(busqueda.trim()
            ? [
                {
                  clave: 'search',
                  etiqueta: 'Búsqueda',
                  valor: busqueda,
                  onQuitar: () => actualizarParametros((siguientes) => siguientes.delete('search')),
                },
              ]
            : []),
          ...(rolFiltro !== null
            ? [
                {
                  clave: 'rolId',
                  etiqueta: 'Rol',
                  valor:
                    consultaRoles.data?.find((rol) => rol.id === rolFiltro)?.nombre ??
                    String(rolFiltro),
                  onQuitar: () => actualizarParametros((siguientes) => siguientes.delete('rolId')),
                },
              ]
            : []),
          ...(areaFiltro !== null
            ? [
                {
                  clave: 'areaId',
                  etiqueta: 'Área',
                  valor: String(areaFiltro),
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
        onLimpiar={limpiarFiltros}
      >
        <div className="space-y-2">
          <Label htmlFor="filtro-usuario-rol">Rol</Label>
          <Select
            value={rolFiltro === null ? '__todos_los_roles__' : String(rolFiltro)}
            onValueChange={(valor) =>
              actualizarParametros((siguientes) => {
                if (valor === '__todos_los_roles__') siguientes.delete('rolId');
                else siguientes.set('rolId', valor);
              })
            }
            disabled={consultaRoles.isPending || consultaRoles.isError}
          >
            <SelectTrigger id="filtro-usuario-rol" className="h-9">
              <SelectValue placeholder="Todos los roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__todos_los_roles__">Todos los roles</SelectItem>
              {(consultaRoles.data ?? []).map((rol) => (
                <SelectItem key={rol.id} value={String(rol.id)}>
                  {ETIQUETAS_ROL[rol.nombre]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {consultaRoles.isError ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-destructive" role="alert">
                {normalizarError(consultaRoles.error).mensaje}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void consultaRoles.refetch()}
              >
                Reintentar
              </Button>
            </div>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="filtro-usuario-area">Área</Label>
          <SelectorArea
            id="filtro-usuario-area"
            soloActivas
            incluirTodas
            value={areaFiltro}
            onChange={(areaId) =>
              actualizarParametros((siguientes) => {
                if (areaId === null) siguientes.delete('areaId');
                else siguientes.set('areaId', String(areaId));
              })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filtro-usuarios-inactivos">Estado</Label>
          <div className="flex h-9 items-center gap-3">
            <Switch
              id="filtro-usuarios-inactivos"
              checked={mostrarInactivos}
              onCheckedChange={(mostrar) =>
                actualizarParametros((siguientes) => {
                  if (mostrar) siguientes.set('inactivos', 'true');
                  else siguientes.delete('inactivos');
                })
              }
            />
            <Label htmlFor="filtro-usuarios-inactivos">Incluir usuarios inactivos</Label>
          </div>
        </div>
      </BarraFiltros>

      {consultaUsuarios.isPending ? (
        <TablaCargando columnas={5} />
      ) : consultaUsuarios.isError ? (
        <EstadoError
          mensaje={normalizarError(errorConsulta).mensaje}
          onReintentar={() => void consultaUsuarios.refetch()}
        />
      ) : usuarios.length === 0 ? (
        <EstadoVacio
          icono={Users}
          titulo={
            filtrosAplicados
              ? 'Sin resultados'
              : mostrarInactivos
                ? 'Aún no hay usuarios registrados'
                : 'No hay usuarios activos'
          }
          descripcion={
            filtrosAplicados
              ? 'No hay usuarios que coincidan con los filtros seleccionados.'
              : 'Los usuarios registrados aparecerán aquí.'
          }
          accion={
            !filtrosAplicados && mostrarInactivos ? (
              <Button type="button" variant="outline" onClick={abrirCreacion}>
                <Plus aria-hidden="true" />
                Nuevo usuario
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div
            className="hidden overflow-hidden rounded-md border border-border bg-card md:block"
            aria-busy={consultaUsuarios.isPlaceholderData}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="sticky right-0 z-10 w-16 bg-muted text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usuarios.map((usuario) => (
                  <TableRow key={usuario.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar aria-hidden="true">
                          <AvatarFallback>
                            {obtenerIniciales(usuario.nombreCompleto)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {nombreCortoPersona(usuario)}
                            {usuario.id === usuarioActual?.id ? (
                              <span className="ml-2 text-xs text-muted-foreground">Tú</span>
                            ) : null}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{usuario.correo}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{ETIQUETAS_ROL[usuario.rol.nombre]}</TableCell>
                    <TableCell>
                      {usuario.area?.nombre ?? (
                        <span className="text-muted-foreground">Sin área</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <InsigniaEstado activo={usuario.activo} />
                    </TableCell>
                    <TableCell className="sticky right-0 z-[1] bg-card text-right group-hover:bg-muted/50">
                      {renderAcciones(usuario)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden" aria-busy={consultaUsuarios.isPlaceholderData}>
            {usuarios.map((usuario) => (
              <li
                className="space-y-3 rounded-md border border-border bg-card p-4"
                key={usuario.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar aria-hidden="true">
                      <AvatarFallback>{obtenerIniciales(usuario.nombreCompleto)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {nombreCortoPersona(usuario)}
                        {usuario.id === usuarioActual?.id ? (
                          <span className="ml-2 text-xs text-muted-foreground">Tú</span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{usuario.correo}</p>
                    </div>
                  </div>
                  {renderAcciones(usuario)}
                </div>
                <p className="text-sm">{ETIQUETAS_ROL[usuario.rol.nombre]}</p>
                <p className="text-sm">
                  {usuario.area?.nombre ?? <span className="text-muted-foreground">Sin área</span>}
                </p>
                <InsigniaEstado activo={usuario.activo} />
              </li>
            ))}
          </ul>

          {paginaUsuarios ? (
            <PaginacionTabla
              pagina={paginaUsuarios.page}
              tamano={tamano}
              totalElementos={paginaUsuarios.totalElements}
              totalPaginas={paginaUsuarios.totalPages}
              onCambiarPagina={(nuevaPagina) => {
                const siguientes = new URLSearchParams(parametros);
                if (nuevaPagina > 0) siguientes.set('page', String(nuevaPagina));
                else siguientes.delete('page');
                setParametros(siguientes);
              }}
              onCambiarTamano={(nuevoTamano) => {
                const siguientes = new URLSearchParams(parametros);
                siguientes.set('size', String(nuevoTamano));
                siguientes.delete('page');
                setParametros(siguientes);
              }}
            />
          ) : null}
        </>
      )}

      <DialogoUsuario
        open={dialogoAbierto}
        usuario={usuarioEnEdicion}
        idUsuarioActual={
          usuarios.find((elemento) => elemento.correo === usuarioActual?.correo)?.id ??
          usuarioActual?.id ??
          null
        }
        onOpenChange={setDialogoAbierto}
      />
      <DialogoImportarUsuariosCsv
        abierto={importacionAbierta}
        alCerrar={() => setImportacionAbierta(false)}
      />
      <DialogoConfirmacion
        open={usuarioSeleccionado !== null}
        onOpenChange={(open) => {
          if (!open && !cambioEstado.isPending) {
            setUsuarioSeleccionado(null);
          }
        }}
        titulo={
          usuarioSeleccionado?.activo ? '¿Desactivar este usuario?' : '¿Activar este usuario?'
        }
        descripcion={
          usuarioSeleccionado?.activo
            ? DESCRIPCION_DESACTIVACION
            : 'El usuario podrá iniciar sesión nuevamente.'
        }
        textoConfirmar={usuarioSeleccionado?.activo ? 'Desactivar' : 'Activar'}
        varianteDestructiva={Boolean(usuarioSeleccionado?.activo)}
        cargando={cambioEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
      />
    </section>
  );
}
