// Autenticación simulada para desarrollo, con respuestas y tokens de la forma de API v1.
import type {
  RespuestaAutenticacionApi,
  Usuario,
  CredencialesInicioSesion,
} from '@/tipos/autenticacion';
import { obtenerRolSimulado } from '@/servicios/simulacion/rolesSimulados';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import type { SolicitudCambioContrasena } from '@/servicios/autenticacionServicio';

const LATENCIA_SIMULADA_MS = 800;
const CONTRASENA_PRUEBA = 'Prueba1234';

const USUARIOS_SIMULADOS: Usuario[] = [
  {
    id: 1,
    nombres: 'Alex',
    apellidoPaterno: 'Rivera',
    apellidoMaterno: 'Vega',
    nombreCompleto: 'Alex Rivera Vega',
    correo: 'alex.rivera@helpdesk.com',
    rol: obtenerRolSimulado('ADMIN'),
    area: { id: 1, nombre: 'Sistemas' },
  },
  {
    id: 2,
    nombres: 'Samuel',
    apellidoPaterno: 'Ortiz',
    apellidoMaterno: 'Luna',
    nombreCompleto: 'Samuel Ortiz Luna',
    correo: 'samuel.ortiz@helpdesk.com',
    rol: obtenerRolSimulado('ADMIN'),
    area: { id: 1, nombre: 'Sistemas' },
  },
  {
    id: 3,
    nombres: 'Paula',
    apellidoPaterno: 'Mendez',
    apellidoMaterno: 'Cruz',
    nombreCompleto: 'Paula Mendez Cruz',
    correo: 'paula.mendez@helpdesk.com',
    rol: obtenerRolSimulado('ADMIN'),
    area: { id: 1, nombre: 'Sistemas' },
  },
];

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, ms);
  });
}

function crearRespuesta(usuario: Usuario): RespuestaAutenticacionApi {
  return {
    accessToken: `simulado-acceso-${usuario.id}-${Date.now()}`,
    refreshToken: `simulado-renovacion-${usuario.id}`,
    tokenType: 'Bearer',
    expiresIn: 1800,
    usuario,
  };
}

export function obtenerUsuarioAutenticadoSimulado(tokenAcceso: string | null): Usuario | null {
  if (!tokenAcceso) {
    return null;
  }
  const coincidencia = /^simulado-acceso-(\d+)-\d+$/.exec(tokenAcceso);
  const usuarioId = coincidencia ? Number(coincidencia[1]) : NaN;
  const usuario = USUARIOS_SIMULADOS.find((candidato) => candidato.id === usuarioId);
  return usuario
    ? {
        ...usuario,
        rol: { ...usuario.rol },
        area: usuario.area ? { ...usuario.area } : null,
      }
    : null;
}

export function obtenerUsuariosAutenticacionSimulados(): Usuario[] {
  return USUARIOS_SIMULADOS.map((usuario) => ({
    ...usuario,
    rol: { ...usuario.rol },
    area: usuario.area ? { ...usuario.area } : null,
  }));
}

export async function iniciarSesionSimulada(
  credenciales: CredencialesInicioSesion,
): Promise<RespuestaAutenticacionApi> {
  await esperar(LATENCIA_SIMULADA_MS);

  const correoNormalizado = credenciales.correo.trim().toLowerCase();
  const usuario = USUARIOS_SIMULADOS.find((candidato) => candidato.correo === correoNormalizado);
  if (!usuario || credenciales.contrasena !== CONTRASENA_PRUEBA) {
    const actividad = await import('@/servicios/simulacion/actividadSimulada');
    actividad.registrarActividad({
      usuarioId: usuario?.id ?? USUARIOS_SIMULADOS[0].id,
      accion: 'INTENTO_FALLIDO',
      detalle: `Intento de acceso fallido para ${correoNormalizado}`,
      entidad: 'autenticación',
      entidadId: correoNormalizado,
    });
    throw Object.assign(new Error('No autorizado'), { status: 401 });
  }

  const actividad = await import('@/servicios/simulacion/actividadSimulada');
  actividad.registrarActividad({
    usuarioId: usuario.id,
    accion: 'INICIO_SESION',
    detalle: 'Inicio de sesión correcto.',
    entidad: 'autenticación',
    entidadId: usuario.id,
  });
  return crearRespuesta(usuario);
}

export async function renovar(refreshToken: string): Promise<RespuestaAutenticacionApi | null> {
  await esperar(LATENCIA_SIMULADA_MS);

  const coincidencia = /^simulado-renovacion-(\d+)$/.exec(refreshToken);
  const usuarioId = coincidencia ? Number(coincidencia[1]) : NaN;
  const usuario = USUARIOS_SIMULADOS.find((candidato) => candidato.id === usuarioId);
  return usuario ? crearRespuesta(usuario) : null;
}

export async function cambiarContrasenaSimulada(
  solicitud: SolicitudCambioContrasena,
): Promise<void> {
  await esperar(LATENCIA_SIMULADA_MS);
  if (solicitud.contrasenaActual !== CONTRASENA_PRUEBA) {
    throw Object.assign(new Error('La contraseña actual no coincide.'), {
      status: 400,
      errors: { contrasenaActual: 'La contraseña actual no coincide.' },
    });
  }
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (usuario) {
    const actividad = await import('@/servicios/simulacion/actividadSimulada');
    actividad.registrarActividad({
      usuarioId: usuario.id,
      accion: 'CAMBIO_CONTRASENA',
      detalle: 'Actualizó su contraseña.',
      entidad: 'usuario',
      entidadId: usuario.id,
    });
  }
}

export async function registrarCierreSesionSimulado(): Promise<void> {
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (!usuario) return;
  const actividad = await import('@/servicios/simulacion/actividadSimulada');
  actividad.registrarActividad({
    usuarioId: usuario.id,
    accion: 'CIERRE_SESION',
    detalle: 'Cierre de sesión.',
    entidad: 'autenticación',
    entidadId: usuario.id,
  });
}
