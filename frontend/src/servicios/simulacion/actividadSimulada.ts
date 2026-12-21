// Historial de actividad de ejemplo paginado para la vista de Sistemas.
import { obtenerUsuariosAdministrativosSimulados } from '@/servicios/simulacion/administracionSimulada';
import { obtenerUsuariosAutenticacionSimulados } from '@/servicios/simulacion/autenticacionSimulada';
import type { AccionActividad, FiltrosActividad, RegistroActividad } from '@/tipos/sistema';

const ACCIONES: AccionActividad[] = [
  'INICIO_SESION',
  'CIERRE_SESION',
  'INTENTO_FALLIDO',
  'CAMBIO_CONTRASENA',
  'USUARIO_CREADO',
  'USUARIO_EDITADO',
  'CAMBIO_ROL',
  'USUARIO_DESACTIVADO',
  'USUARIO_ACTIVADO',
  'CATALOGO_CREADO',
  'CATALOGO_EDITADO',
  'CATALOGO_DESACTIVADO',
  'CONFIGURACION_EDITADA',
  'DIA_INHABIL_AGREGADO',
  'DIA_INHABIL_ELIMINADO',
  'REPORTE_EXPORTADO',
  'IMPORTACION_USUARIOS',
];

const DETALLES_EJEMPLO: Record<AccionActividad, string> = {
  INICIO_SESION: 'Inicio de sesión correcto.',
  CIERRE_SESION: 'Cierre de sesión.',
  INTENTO_FALLIDO: 'Intento de acceso rechazado.',
  CAMBIO_CONTRASENA: 'Actualizó su método de acceso.',
  USUARIO_CREADO: 'Creó una cuenta de usuario.',
  USUARIO_EDITADO: 'Editó una cuenta de usuario.',
  CAMBIO_ROL: 'Cambió el rol de un usuario.',
  USUARIO_DESACTIVADO: 'Desactivó una cuenta de usuario.',
  USUARIO_ACTIVADO: 'Activó una cuenta de usuario.',
  CATALOGO_CREADO: 'Creó un registro de catálogo.',
  CATALOGO_EDITADO: 'Editó un registro de catálogo.',
  CATALOGO_DESACTIVADO: 'Desactivó un registro de catálogo.',
  CONFIGURACION_EDITADA: 'Actualizó la configuración general.',
  DIA_INHABIL_AGREGADO: 'Agregó una fecha al calendario inhábil.',
  DIA_INHABIL_ELIMINADO: 'Eliminó una fecha del calendario inhábil.',
  REPORTE_EXPORTADO: 'Exportó una sección de reportes.',
  IMPORTACION_USUARIOS: 'Importó cuentas de usuario.',
};

function crearRegistros(): RegistroActividad[] {
  const usuariosAdmin = obtenerUsuariosAdministrativosSimulados();
  const usuariosSesion = obtenerUsuariosAutenticacionSimulados();
  const usuarios = [...usuariosAdmin, ...usuariosSesion].filter(
    (usuario, indice, lista) => lista.findIndex((otro) => otro.id === usuario.id) === indice,
  );
  return Array.from({ length: 64 }, (_, indice) => {
    const usuario = usuarios[indice % usuarios.length];
    const accion = ACCIONES[indice % ACCIONES.length];
    const fecha = new Date(Date.now() - indice * 3 * 60 * 60 * 1000);
    return {
      id: indice + 1,
      fecha: fecha.toISOString(),
      usuario: {
        id: usuario.id,
        nombres: usuario.nombres,
        apellidoPaterno: usuario.apellidoPaterno,
        apellidoMaterno: usuario.apellidoMaterno ?? null,
        nombreCompleto: usuario.nombreCompleto,
      },
      accion,
      detalle: DETALLES_EJEMPLO[accion],
      ip: indice % 4 === 0 ? null : `10.20.${(indice % 20) + 1}.${(indice % 200) + 10}`,
    };
  });
}

const REGISTROS = crearRegistros();
let siguienteIdActividad = Math.max(...REGISTROS.map((registro) => registro.id)) + 1;

export interface DatosActividadSimulada {
  usuarioId: number;
  accion: AccionActividad;
  detalle: string;
  entidad?: string;
  entidadId?: string | number;
}

export function registrarActividad(datos: DatosActividadSimulada): void {
  const usuariosAdmin = obtenerUsuariosAdministrativosSimulados();
  const usuariosSesion = obtenerUsuariosAutenticacionSimulados();
  const usuario = [...usuariosAdmin, ...usuariosSesion].find(
    (persona) => persona.id === datos.usuarioId,
  );
  if (!usuario) return;
  // Las simulaciones envían detalles descriptivos ya depurados y nunca adjuntan credenciales ni archivos.
  const detalleSeguro = datos.detalle.slice(0, 500);
  REGISTROS.unshift({
    id: siguienteIdActividad++,
    fecha: new Date().toISOString(),
    usuario: {
      id: usuario.id,
      nombres: usuario.nombres,
      apellidoPaterno: usuario.apellidoPaterno,
      apellidoMaterno: usuario.apellidoMaterno ?? null,
      nombreCompleto: usuario.nombreCompleto,
    },
    accion: datos.accion,
    detalle: detalleSeguro,
    ip: null,
    ...(datos.entidad ? { entidad: datos.entidad } : {}),
    ...(datos.entidadId !== undefined ? { entidadId: datos.entidadId } : {}),
  });
}

export async function listarActividadSimulada(filtros: FiltrosActividad) {
  await new Promise((resolver) => window.setTimeout(resolver, 180));
  const filtrados = REGISTROS.filter((registro) => {
    const fecha = registro.fecha.slice(0, 10);
    return (
      (!filtros.desde || fecha >= filtros.desde) &&
      (!filtros.hasta || fecha <= filtros.hasta) &&
      (filtros.usuarioId === undefined || registro.usuario.id === filtros.usuarioId) &&
      (!filtros.accion || registro.accion === filtros.accion)
    );
  }).sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
  const totalElements = filtrados.length;
  const totalPages = Math.ceil(totalElements / filtros.tamano);
  const inicio = filtros.pagina * filtros.tamano;
  return {
    content: filtrados.slice(inicio, inicio + filtros.tamano),
    page: filtros.pagina,
    size: filtros.tamano,
    totalElements,
    totalPages,
    last: filtros.pagina >= totalPages - 1,
  };
}
