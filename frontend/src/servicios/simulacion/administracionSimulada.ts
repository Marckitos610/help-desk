// Catálogos administrativos en memoria para desarrollo, con latencia y errores de API simulados.
import type { DetalleProblema } from '@/tipos/api';
import type {
  AreaAdmin,
  PrioridadAdmin,
  SolicitudAreaApi,
  SolicitudEstadoApi,
  SolicitudPrioridadApi,
  SolicitudTipoIncidenciaApi,
  FiltrosTiposIncidenciaAdmin,
  TipoIncidenciaAdmin,
} from '@/tipos/catalogos';
import type { AreaResumen, Rol } from '@/tipos/autenticacion';
import type {
  FiltrosUsuariosApi,
  SolicitudActualizarUsuarioApi,
  SolicitudCrearUsuarioApi,
  UsuarioImportacionApi,
  UsuarioAdmin,
} from '@/tipos/usuarios';
import type { RespuestaPaginada } from '@/tipos/api';
import { obtenerRolSimulado, ROLES_SIMULADOS } from '@/servicios/simulacion/rolesSimulados';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import { obtenerUsuarioAutenticadoSimulado } from '@/servicios/simulacion/autenticacionSimulada';

const LATENCIA_SIMULADA_MS = 300;

let areas: AreaAdmin[] = [
  { id: 1, nombre: 'Sistemas', descripcion: 'Soporte de equipos, cuentas y aplicaciones.', activo: true },
  { id: 2, nombre: 'Recursos Humanos', descripcion: 'Atención de solicitudes de personal.', activo: true },
  { id: 3, nombre: 'Mantenimiento', descripcion: 'Revisión y reparación de instalaciones y equipo.', activo: true },
  { id: 4, nombre: 'Administración', descripcion: 'Gestión de compras y servicios internos.', activo: true },
];

let prioridades: PrioridadAdmin[] = [
  {
    id: 1,
    nombre: 'Crítica',
    nivelOrden: 1,
    tiempoObjetivoMinutos: 60,
    colorHex: '#DC2626',
    activo: true,
  },
  {
    id: 2,
    nombre: 'Alta',
    nivelOrden: 2,
    tiempoObjetivoMinutos: 480,
    colorHex: '#EA580C',
    activo: true,
  },
  {
    id: 3,
    nombre: 'Media',
    nivelOrden: 3,
    tiempoObjetivoMinutos: 1440,
    colorHex: '#CA8A04',
    activo: true,
  },
  {
    id: 4,
    nombre: 'Baja',
    nivelOrden: 4,
    tiempoObjetivoMinutos: 2400,
    colorHex: '#2563EB',
    activo: true,
  },
];

const TIPOS_INICIALES: Array<Omit<TipoIncidenciaAdmin, 'id'>> = [
  { areaId: 1, nombre: 'Acceso a cuenta', descripcion: 'Problema para iniciar sesión o recuperar credenciales.', activo: true },
  { areaId: 1, nombre: 'Falla de software', descripcion: 'Error o solicitud de instalación de una aplicación.', activo: true },
  { areaId: 1, nombre: 'Equipo de cómputo', descripcion: 'Falla de computadora, impresora o periférico.', activo: true },
  { areaId: 2, nombre: 'Solicitud de personal', descripcion: 'Consulta o gestión relacionada con una persona empleada.', activo: true },
  { areaId: 2, nombre: 'Prestaciones', descripcion: 'Consulta sobre prestaciones y políticas internas.', activo: true },
  { areaId: 3, nombre: 'Reparación de instalaciones', descripcion: 'Reporte de daños que requieren mantenimiento.', activo: true },
  { areaId: 3, nombre: 'Climatización e iluminación', descripcion: 'Revisión de equipos de ventilación o luminarias.', activo: true },
  { areaId: 4, nombre: 'Compra de suministros', descripcion: 'Solicitud de materiales para la operación.', activo: true },
  { areaId: 4, nombre: 'Reserva de espacio', descripcion: 'Solicitud para reservar una sala o equipo compartido.', activo: true },
];

let tiposIncidencia: TipoIncidenciaAdmin[] = TIPOS_INICIALES.map((tipo, indice) => ({
  ...tipo,
  id: indice + 1,
}));

interface DatosUsuarioSimulado {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  correo: string;
  areaId: number;
}

const DATOS_USUARIOS_SIMULADOS: DatosUsuarioSimulado[] = [
  {
    nombres: 'Alex',
    apellidoPaterno: 'Rivera',
    apellidoMaterno: 'Vega',
    correo: 'alex.rivera@helpdesk.com',
    areaId: 1,
  },
  {
    nombres: 'Samuel',
    apellidoPaterno: 'Ortiz',
    apellidoMaterno: 'Luna',
    correo: 'samuel.ortiz@helpdesk.com',
    areaId: 1,
  },
  {
    nombres: 'Paula',
    apellidoPaterno: 'Mendez',
    apellidoMaterno: 'Cruz',
    correo: 'paula.mendez@helpdesk.com',
    areaId: 1,
  },
];

let usuarios: UsuarioAdmin[] = DATOS_USUARIOS_SIMULADOS.map((datos, indice) => {
  const rol = obtenerRolSimulado('ADMIN');
  const area = areas.find((elemento) => elemento.id === datos.areaId);
  if (!area) throw new Error('No se encontró el área para las cuentas simuladas.');
  const nombreCompleto = `${datos.nombres} ${datos.apellidoPaterno} ${datos.apellidoMaterno}`;
  return {
    id: indice + 1,
    nombres: datos.nombres,
    apellidoPaterno: datos.apellidoPaterno,
    apellidoMaterno: datos.apellidoMaterno,
    nombreCompleto,
    correo: datos.correo,
    rol,
    area: { id: area.id, nombre: area.nombre },
    activo: true,
  };
});

export function obtenerCatalogosSimulados(): {
  areas: AreaAdmin[];
  tiposIncidencia: TipoIncidenciaAdmin[];
  prioridades: PrioridadAdmin[];
} {
  return {
    areas: areas.map((area) => ({ ...area })),
    tiposIncidencia: tiposIncidencia.map((tipo) => ({ ...tipo })),
    prioridades: prioridades.map((prioridad) => ({ ...prioridad })),
  };
}

export function obtenerUsuariosAdministrativosSimulados(): UsuarioAdmin[] {
  return usuarios.map(clonarUsuario);
}

function clonarUsuario(usuario: UsuarioAdmin): UsuarioAdmin {
  return {
    ...usuario,
    rol: { ...usuario.rol },
    area: usuario.area ? { ...usuario.area } : null,
  };
}

function esperar(): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, LATENCIA_SIMULADA_MS);
  });
}

async function registrarActividadActual(
  accion: import('@/tipos/sistema').AccionActividad,
  detalle: string,
  entidad: string,
  entidadId: string | number,
): Promise<void> {
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (!usuario) return;
  const actividad = await import('@/servicios/simulacion/actividadSimulada');
  actividad.registrarActividad({ usuarioId: usuario.id, accion, detalle, entidad, entidadId });
}

function crearError(detalle: DetalleProblema): Error & DetalleProblema {
  return Object.assign(new Error(detalle.title), detalle);
}

function crearErrorNoEncontrado(recurso: string): Error & DetalleProblema {
  return crearError({
    type: 'about:blank',
    title: 'Recurso no encontrado',
    status: 404,
    detail: `No se encontró ${recurso}.`,
    instance: `/admin/${recurso}`,
    timestamp: new Date().toISOString(),
  });
}

function normalizarNombre(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es');
}

function crearErrorCampo(
  status: number,
  title: string,
  detail: string,
  instance: string,
  campo: string,
  mensaje: string,
): Error & DetalleProblema {
  return crearError({
    type: 'about:blank',
    title,
    status,
    detail,
    instance,
    timestamp: new Date().toISOString(),
    errors: { [campo]: mensaje },
  });
}

function validarNombreArea(nombre: string, idExcluir?: number): void {
  const existe = areas.some(
    (area) => area.id !== idExcluir && normalizarNombre(area.nombre) === normalizarNombre(nombre),
  );
  if (existe) {
    throw crearError({
      type: 'about:blank',
      title: 'Conflicto',
      status: 409,
      detail: 'Ya existe un área con ese nombre.',
      instance: '/admin/areas',
      timestamp: new Date().toISOString(),
      errors: { nombre: 'Ya existe un área con ese nombre' },
    });
  }
}

export async function listarAreas(): Promise<AreaAdmin[]> {
  await esperar();
  return areas.map((area) => ({ ...area }));
}

export async function crearArea(solicitud: SolicitudAreaApi): Promise<AreaAdmin> {
  await esperar();
  validarNombreArea(solicitud.nombre);

  const nuevaArea: AreaAdmin = {
    id: Math.max(0, ...areas.map((area) => area.id)) + 1,
    ...solicitud,
    activo: true,
  };
  areas = [...areas, nuevaArea];
  await registrarActividadActual(
    'CATALOGO_CREADO',
    `Creó el área ${nuevaArea.nombre}.`,
    'area',
    nuevaArea.id,
  );
  return { ...nuevaArea };
}

export async function actualizarArea(id: number, solicitud: SolicitudAreaApi): Promise<AreaAdmin> {
  await esperar();
  const area = areas.find((elemento) => elemento.id === id);
  if (!area) {
    throw crearErrorNoEncontrado(`areas/${id}`);
  }
  validarNombreArea(solicitud.nombre, id);

  const actualizada = { ...area, ...solicitud };
  areas = areas.map((elemento) => (elemento.id === id ? actualizada : elemento));
  await registrarActividadActual(
    'CATALOGO_EDITADO',
    `Editó el área ${actualizada.nombre}.`,
    'area',
    id,
  );
  return { ...actualizada };
}

export async function cambiarEstadoArea(
  id: number,
  solicitud: SolicitudEstadoApi,
): Promise<AreaAdmin> {
  await esperar();
  const area = areas.find((elemento) => elemento.id === id);
  if (!area) {
    throw crearErrorNoEncontrado(`areas/${id}`);
  }

  const actualizada = { ...area, activo: solicitud.activo };
  areas = areas.map((elemento) => (elemento.id === id ? actualizada : elemento));
  await registrarActividadActual(
    solicitud.activo ? 'CATALOGO_EDITADO' : 'CATALOGO_DESACTIVADO',
    `${solicitud.activo ? 'Activó' : 'Desactivó'} el área ${actualizada.nombre}.`,
    'area',
    id,
  );
  return { ...actualizada };
}

export async function listarPrioridades(): Promise<PrioridadAdmin[]> {
  await esperar();
  return prioridades.map((prioridad) => ({ ...prioridad }));
}

export async function actualizarPrioridad(
  id: number,
  solicitud: SolicitudPrioridadApi,
): Promise<PrioridadAdmin> {
  await esperar();
  const prioridad = prioridades.find((elemento) => elemento.id === id);
  if (!prioridad) {
    throw crearErrorNoEncontrado(`prioridades/${id}`);
  }

  const actualizada = { ...prioridad, ...solicitud };
  prioridades = prioridades.map((elemento) => (elemento.id === id ? actualizada : elemento));
  await registrarActividadActual(
    !actualizada.activo && prioridad.activo ? 'CATALOGO_DESACTIVADO' : 'CATALOGO_EDITADO',
    `${actualizada.activo ? 'Editó' : 'Desactivó'} la prioridad ${actualizada.nombre}.`,
    'prioridad',
    id,
  );
  return { ...actualizada };
}

export async function listarTiposIncidencia(
  filtros: FiltrosTiposIncidenciaAdmin,
): Promise<RespuestaPaginada<TipoIncidenciaAdmin>> {
  await esperar();
  const busqueda = normalizarNombre(filtros.search ?? '');
  const filtrados = tiposIncidencia.filter((tipo) => {
    const textoTipo = normalizarNombre(`${tipo.nombre} ${tipo.descripcion}`);
    return (
      textoTipo.includes(busqueda) &&
      (filtros.areaId === undefined || tipo.areaId === filtros.areaId) &&
      (filtros.activo === undefined || tipo.activo === filtros.activo)
    );
  });
  const totalElements = filtrados.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;

  return {
    content: filtrados.slice(inicio, inicio + filtros.size).map((tipo) => ({ ...tipo })),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: filtros.page >= totalPages - 1,
  };
}

function validarNombreTipo(nombre: string, areaId: number, idExcluir?: number): void {
  const repetido = tiposIncidencia.some(
    (tipo) =>
      tipo.id !== idExcluir &&
      tipo.areaId === areaId &&
      normalizarNombre(tipo.nombre) === normalizarNombre(nombre),
  );
  if (repetido) {
    throw crearErrorCampo(
      409,
      'Conflicto',
      'Ya existe un tipo con ese nombre en el área.',
      '/admin/tipos-incidencia',
      'nombre',
      'Ya existe un tipo con ese nombre en el área',
    );
  }
}

function validarArea(areaId: number): AreaAdmin {
  const area = areas.find((elemento) => elemento.id === areaId);
  if (!area) {
    throw crearErrorNoEncontrado(`areas/${areaId}`);
  }
  return area;
}

export async function crearTipoIncidencia(
  solicitud: SolicitudTipoIncidenciaApi,
): Promise<TipoIncidenciaAdmin> {
  await esperar();
  validarArea(solicitud.areaId);
  validarNombreTipo(solicitud.nombre, solicitud.areaId);

  const nuevoTipo: TipoIncidenciaAdmin = {
    id: Math.max(0, ...tiposIncidencia.map((tipo) => tipo.id)) + 1,
    ...solicitud,
    activo: true,
  };
  tiposIncidencia = [...tiposIncidencia, nuevoTipo];
  await registrarActividadActual(
    'CATALOGO_CREADO',
    `Creó el tipo de incidencia ${nuevoTipo.nombre}.`,
    'tipo-incidencia',
    nuevoTipo.id,
  );
  return { ...nuevoTipo };
}

export async function actualizarTipoIncidencia(
  id: number,
  solicitud: SolicitudTipoIncidenciaApi,
): Promise<TipoIncidenciaAdmin> {
  await esperar();
  const tipo = tiposIncidencia.find((elemento) => elemento.id === id);
  if (!tipo) {
    throw crearErrorNoEncontrado(`tipos-incidencia/${id}`);
  }
  validarArea(solicitud.areaId);
  validarNombreTipo(solicitud.nombre, solicitud.areaId, id);

  const actualizado = { ...tipo, ...solicitud };
  tiposIncidencia = tiposIncidencia.map((elemento) =>
    elemento.id === id ? actualizado : elemento,
  );
  await registrarActividadActual(
    'CATALOGO_EDITADO',
    `Editó el tipo de incidencia ${actualizado.nombre}.`,
    'tipo-incidencia',
    id,
  );
  return { ...actualizado };
}

export async function cambiarEstadoTipoIncidencia(
  id: number,
  solicitud: SolicitudEstadoApi,
): Promise<TipoIncidenciaAdmin> {
  await esperar();
  const tipo = tiposIncidencia.find((elemento) => elemento.id === id);
  if (!tipo) {
    throw crearErrorNoEncontrado(`tipos-incidencia/${id}`);
  }

  const actualizado = { ...tipo, activo: solicitud.activo };
  tiposIncidencia = tiposIncidencia.map((elemento) =>
    elemento.id === id ? actualizado : elemento,
  );
  await registrarActividadActual(
    solicitud.activo ? 'CATALOGO_EDITADO' : 'CATALOGO_DESACTIVADO',
    `${solicitud.activo ? 'Activó' : 'Desactivó'} el tipo de incidencia ${actualizado.nombre}.`,
    'tipo-incidencia',
    id,
  );
  return { ...actualizado };
}

function obtenerRolYArea(
  rolId: number,
  areaId: number | null,
): { rol: Rol; area: AreaResumen | null } {
  const rol = ROLES_SIMULADOS.find((elemento) => elemento.id === rolId);
  if (!rol) {
    throw crearErrorCampo(
      400,
      'Solicitud no válida',
      'El rol seleccionado no es válido.',
      '/admin/usuarios',
      'rolId',
      'Selecciona un rol válido',
    );
  }
  if (rol.esAreaOperativa && areaId === null) {
    throw crearErrorCampo(
      400,
      'Solicitud no válida',
      'El área es obligatoria para este rol.',
      '/admin/usuarios',
      'areaId',
      'El área es obligatoria para este rol',
    );
  }
  if (!rol.esAreaOperativa && areaId !== null) {
    throw crearErrorCampo(
      400,
      'Solicitud no válida',
      'Este rol no pertenece a un área.',
      '/admin/usuarios',
      'areaId',
      'Este rol no pertenece a un área',
    );
  }

  const area = areaId === null ? null : validarArea(areaId);
  return { rol: { ...rol }, area: area ? { id: area.id, nombre: area.nombre } : null };
}

function validarCorreoUsuario(correo: string, idExcluir?: number): void {
  const correoNormalizado = correo.trim().toLocaleLowerCase('es');
  const repetido = usuarios.some(
    (usuario) =>
      usuario.id !== idExcluir && usuario.correo.toLocaleLowerCase('es') === correoNormalizado,
  );
  if (repetido) {
    throw crearErrorCampo(
      409,
      'Conflicto',
      'Ya existe un usuario con ese correo.',
      '/admin/usuarios',
      'correo',
      'Ya existe un usuario con ese correo',
    );
  }
}

export async function listarUsuarios(
  filtros: FiltrosUsuariosApi,
): Promise<RespuestaPaginada<UsuarioAdmin>> {
  await esperar();
  const busqueda = normalizarNombre(filtros.search ?? '');
  const filtrados = usuarios.filter((usuario) => {
    const textoUsuario = normalizarNombre(`${usuario.nombreCompleto} ${usuario.correo}`);
    return (
      textoUsuario.includes(busqueda) &&
      (filtros.rolId === undefined || usuario.rol.id === filtros.rolId) &&
      (filtros.areaId === undefined || usuario.area?.id === filtros.areaId) &&
      (filtros.activo === undefined || usuario.activo === filtros.activo)
    );
  });
  const totalElements = filtrados.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;

  return {
    content: filtrados.slice(inicio, inicio + filtros.size).map(clonarUsuario),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: totalPages === 0 || filtros.page >= totalPages - 1,
  };
}

export async function crearUsuario(solicitud: SolicitudCrearUsuarioApi): Promise<UsuarioAdmin> {
  await esperar();
  const { rol, area } = obtenerRolYArea(solicitud.rolId, solicitud.areaId);
  validarCorreoUsuario(solicitud.correo);

  const nuevoUsuario: UsuarioAdmin = {
    id: Math.max(0, ...usuarios.map((usuario) => usuario.id)) + 1,
    nombres: solicitud.nombres,
    apellidoPaterno: solicitud.apellidoPaterno,
    apellidoMaterno: solicitud.apellidoMaterno ?? null,
    nombreCompleto: solicitud.nombreCompleto,
    correo: solicitud.correo,
    rol,
    area,
    activo: true,
  };
  usuarios = [...usuarios, nuevoUsuario];
  await registrarActividadActual(
    'USUARIO_CREADO',
    `Creó la cuenta de ${nuevoUsuario.nombreCompleto}.`,
    'usuario',
    nuevoUsuario.id,
  );
  return clonarUsuario(nuevoUsuario);
}

export async function importarUsuariosSimulados(
  filas: UsuarioImportacionApi[],
): Promise<{ creados: number; errores: Array<{ fila: number; motivo: string }> }> {
  let creados = 0;
  const errores: Array<{ fila: number; motivo: string }> = [];
  for (const [indice, fila] of filas.entries()) {
    try {
      const nombreCompleto = [fila.nombres, fila.apellidoPaterno, fila.apellidoMaterno]
        .filter(Boolean)
        .join(' ');
      await crearUsuario({ ...fila, nombreCompleto, password: '' });
      creados += 1;
    } catch (error: unknown) {
      errores.push({
        fila: indice + 2,
        motivo: error instanceof Error ? error.message : 'No se pudo crear.',
      });
    }
  }
  await registrarActividadActual(
    'IMPORTACION_USUARIOS',
    `Importó ${creados} usuarios; ${errores.length} filas con error.`,
    'importacion-usuarios',
    Date.now(),
  );
  return { creados, errores };
}

export async function actualizarUsuario(
  id: number,
  solicitud: SolicitudActualizarUsuarioApi,
): Promise<UsuarioAdmin> {
  await esperar();
  const usuario = usuarios.find((elemento) => elemento.id === id);
  if (!usuario) {
    throw crearErrorNoEncontrado(`usuarios/${id}`);
  }
  const { rol, area } = obtenerRolYArea(solicitud.rolId, solicitud.areaId);
  const usuarioActual = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  const esUsuarioActual = usuarioActual?.id === id || usuarioActual?.correo === usuario.correo;
  if (esUsuarioActual && usuarioActual?.rol.nombre === 'ADMIN' && rol.nombre !== 'ADMIN') {
    throw new Error('No puedes quitarte el rol de Sistemas.');
  }
  validarCorreoUsuario(solicitud.correo, id);

  const actualizado = {
    ...usuario,
    nombres: solicitud.nombres,
    apellidoPaterno: solicitud.apellidoPaterno,
    apellidoMaterno: solicitud.apellidoMaterno ?? null,
    nombreCompleto: solicitud.nombreCompleto,
    correo: solicitud.correo,
    rol,
    area,
  };
  usuarios = usuarios.map((elemento) => (elemento.id === id ? actualizado : elemento));
  await registrarActividadActual(
    'USUARIO_EDITADO',
    `Editó la cuenta de ${actualizado.nombreCompleto}.`,
    'usuario',
    id,
  );
  if (usuario.rol.id !== actualizado.rol.id) {
    await registrarActividadActual(
      'CAMBIO_ROL',
      `Cambió el rol de ${actualizado.nombreCompleto} de ${usuario.rol.nombre} a ${actualizado.rol.nombre}.`,
      'usuario',
      id,
    );
  }
  return clonarUsuario(actualizado);
}

export async function cambiarEstadoUsuario(
  id: number,
  solicitud: SolicitudEstadoApi,
): Promise<UsuarioAdmin> {
  await esperar();
  const usuario = usuarios.find((elemento) => elemento.id === id);
  if (!usuario) {
    throw crearErrorNoEncontrado(`usuarios/${id}`);
  }
  const actualizado = { ...usuario, activo: solicitud.activo };
  const usuarioActual = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  const esUsuarioActual = usuarioActual?.id === id || usuarioActual?.correo === usuario.correo;
  if (esUsuarioActual && usuarioActual?.rol.nombre === 'ADMIN' && !solicitud.activo) {
    throw new Error('No puedes desactivar tu propia cuenta de Sistemas.');
  }
  usuarios = usuarios.map((elemento) => (elemento.id === id ? actualizado : elemento));
  await registrarActividadActual(
    solicitud.activo ? 'USUARIO_ACTIVADO' : 'USUARIO_DESACTIVADO',
    `${solicitud.activo ? 'Activó' : 'Desactivó'} la cuenta de ${usuario.nombreCompleto}.`,
    'usuario',
    id,
  );
  return clonarUsuario(actualizado);
}
