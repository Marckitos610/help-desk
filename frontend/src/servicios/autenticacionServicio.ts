// Fachada de autenticación que traduce los nombres internos al contrato literal de la API v1.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { clienteHttp } from '@/servicios/clienteHttp';
import {
  establecerUsuarioActual,
  guardarTokens,
  limpiarTokens,
  obtenerTokenRenovacion,
} from '@/servicios/almacenTokens';
import {
  respuestaAutenticacionApiEsquema,
  usuarioApiEsquema,
} from '@/esquemas/autenticacionApiEsquema';
import type {
  CredencialesInicioSesion,
  SolicitudInicioSesionApi,
  Usuario,
} from '@/tipos/autenticacion';

export interface SolicitudCambioContrasena {
  contrasenaActual: string;
  contrasenaNueva: string;
}

export async function iniciarSesion(credenciales: CredencialesInicioSesion): Promise<Usuario> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/autenticacionSimulada');
    const respuesta = await simulacion.iniciarSesionSimulada(credenciales);
    guardarTokens(respuesta);
    return respuesta.usuario;
  }

  const solicitud: SolicitudInicioSesionApi = {
    correo: credenciales.correo,
    password: credenciales.contrasena,
  };
  const respuesta = await clienteHttp.post<unknown>(
    ENDPOINTS.autenticacion.iniciarSesion,
    solicitud,
  );
  const datos = respuestaAutenticacionApiEsquema.parse(respuesta.data);
  guardarTokens(datos);
  return datos.usuario;
}

export async function renovarSesion(): Promise<Usuario | null> {
  const refreshToken = obtenerTokenRenovacion();
  if (!refreshToken) {
    return null;
  }

  try {
    if (import.meta.env.DEV && entorno.usarSimulacion) {
      const simulacion = await import('@/servicios/simulacion/autenticacionSimulada');
      const respuestaSimulada = await simulacion.renovar(refreshToken);
      if (!respuestaSimulada) {
        limpiarTokens();
        return null;
      }
      const datosSimulados = respuestaAutenticacionApiEsquema.parse(respuestaSimulada);
      guardarTokens(datosSimulados);
      return datosSimulados.usuario;
    }

    const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.autenticacion.renovar, {
      refreshToken,
    });
    const datos = respuestaAutenticacionApiEsquema.parse(respuesta.data);
    guardarTokens(datos);
    return datos.usuario;
  } catch {
    limpiarTokens();
    return null;
  }
}

export async function obtenerPerfil(): Promise<Usuario> {
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.autenticacion.perfil);
  const perfil = usuarioApiEsquema.parse(respuesta.data);
  establecerUsuarioActual(perfil);
  return perfil;
}

export async function cerrarSesion(): Promise<void> {
  // Pendiente: llamar a POST /auth/logout cuando backend lo exponga, para revocar el refreshToken en el servidor.
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/autenticacionSimulada');
    await simulacion.registrarCierreSesionSimulado();
  }
  limpiarTokens();
}

export async function cambiarContrasena(solicitud: SolicitudCambioContrasena): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/autenticacionSimulada');
    await simulacion.cambiarContrasenaSimulada(solicitud);
    return;
  }
  await clienteHttp.put(ENDPOINTS.perfil.cambiarContrasena, solicitud);
}
