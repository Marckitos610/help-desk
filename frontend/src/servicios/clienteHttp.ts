// Cliente HTTP Bearer, renovación de sesión de vuelo único y normalización de errores RFC 7807.
import axios from 'axios';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { respuestaAutenticacionApiEsquema } from '@/esquemas/autenticacionApiEsquema';
import type { DetalleProblema } from '@/tipos/api';
import {
  guardarTokens,
  limpiarTokens,
  obtenerTokenAcceso,
  obtenerTokenRenovacion,
} from '@/servicios/almacenTokens';

declare module 'axios' {
  interface AxiosRequestConfig {
    _reintentado?: boolean;
  }
}

export const clienteHttp = axios.create({
  baseURL: entorno.urlApi,
  timeout: 15000,
});

const clienteRenovacion = axios.create({
  baseURL: entorno.urlApi,
  timeout: 15000,
});

let renovacionEnCurso: Promise<void> | null = null;

function esRutaAutenticacion(url: string | undefined, ruta: string): boolean {
  return (url?.split('?')[0] ?? '').endsWith(ruta);
}

function notificarSesionExpirada(): void {
  window.dispatchEvent(new Event('sesion-expirada'));
}

function renovarTokens(): Promise<void> {
  if (!renovacionEnCurso) {
    const refreshToken = obtenerTokenRenovacion();
    if (!refreshToken) {
      limpiarTokens();
      notificarSesionExpirada();
      return Promise.reject(new Error('No hay token de renovación disponible.'));
    }

    renovacionEnCurso = clienteRenovacion
      .post<unknown>(ENDPOINTS.autenticacion.renovar, { refreshToken })
      .then(({ data }) => {
        const respuesta = respuestaAutenticacionApiEsquema.parse(data);
        guardarTokens(respuesta);
      })
      .catch((error: unknown) => {
        limpiarTokens();
        notificarSesionExpirada();
        throw error;
      })
      .finally(() => {
        renovacionEnCurso = null;
      });
  }

  return renovacionEnCurso;
}

clienteHttp.interceptors.request.use((config) => {
  const token = obtenerTokenAcceso();
  const esInicioSesion = esRutaAutenticacion(config.url, ENDPOINTS.autenticacion.iniciarSesion);
  const esRenovacion = esRutaAutenticacion(config.url, ENDPOINTS.autenticacion.renovar);

  if (token && !esInicioSesion && !esRenovacion) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

clienteHttp.interceptors.response.use(
  (respuesta) => respuesta,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error);
    }

    const datosError = error.response?.data;
    if (
      typeof datosError === 'object' &&
      datosError !== null &&
      'instance' in datosError &&
      datosError.instance === '/error'
    ) {
      return Promise.reject(error);
    }

    const config = error.config;
    const esInicioSesion = esRutaAutenticacion(config.url, ENDPOINTS.autenticacion.iniciarSesion);
    const esRenovacion = esRutaAutenticacion(config.url, ENDPOINTS.autenticacion.renovar);

    if (esInicioSesion || esRenovacion) {
      return Promise.reject(error);
    }

    if (config._reintentado) {
      limpiarTokens();
      notificarSesionExpirada();
      return Promise.reject(error);
    }

    config._reintentado = true;
    await renovarTokens();
    return clienteHttp(config);
  },
);

function extraerEstado(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const estado = error.status;
    return typeof estado === 'number' ? estado : undefined;
  }
  return undefined;
}

function extraerDetalle(error: unknown): string | undefined {
  const datos: unknown = axios.isAxiosError(error) ? error.response?.data : error;
  if (typeof datos === 'object' && datos !== null && 'detail' in datos) {
    return typeof datos.detail === 'string' ? datos.detail.slice(0, 300) : undefined;
  }
  return undefined;
}

function extraerErroresCampo(error: unknown): Record<string, string> {
  const datos: unknown = axios.isAxiosError<DetalleProblema>(error) ? error.response?.data : error;
  if (typeof datos !== 'object' || datos === null || !('errors' in datos)) {
    return {};
  }

  const errores = datos.errors;
  if (typeof errores !== 'object' || errores === null || Array.isArray(errores)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(errores).filter((entrada): entrada is [string, string] => {
      return typeof entrada[1] === 'string';
    }),
  );
}

export function normalizarError(
  error: unknown,
  contexto?: 'autenticacion',
): { mensaje: string; erroresCampo: Record<string, string> } {
  const estado = extraerEstado(error);
  const erroresCampo = extraerErroresCampo(error);

  if (contexto === 'autenticacion' && (estado === 400 || estado === 401)) {
    return { mensaje: 'Correo o contraseña incorrectos.', erroresCampo: {} };
  }
  if (estado === 429) {
    return { mensaje: 'Demasiados intentos. Espera unos minutos.', erroresCampo: {} };
  }
  if (estado === 401) {
    return { mensaje: 'La sesión ya no es válida. Inicia sesión nuevamente e inténtalo otra vez.', erroresCampo: {} };
  }
  if (estado === 403) {
    return { mensaje: 'No tienes permisos para realizar esta acción.', erroresCampo: {} };
  }
  if (estado === 404) {
    return { mensaje: 'El recurso solicitado no existe.', erroresCampo: {} };
  }
  if (estado === 400 || estado === 409 || estado === 422) {
    return {
      // detail se muestra solo como texto plano; React lo escapa.
      mensaje: extraerDetalle(error) ?? 'Los datos enviados no son válidos.',
      erroresCampo,
    };
  }
  if (
    (axios.isAxiosError(error) &&
      (!error.response ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ERR_NETWORK')) ||
    (typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.code === 'ERR_NETWORK'))
  ) {
    return { mensaje: 'No fue posible conectar con el servidor.', erroresCampo: {} };
  }

  return { mensaje: 'Ocurrió un error inesperado. Intenta de nuevo.', erroresCampo: {} };
}
