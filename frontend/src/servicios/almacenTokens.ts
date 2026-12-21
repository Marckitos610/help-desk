// Decisión temporal mientras se cierra el punto 8 del contrato. Si backend adopta una cookie
// HttpOnly para el refreshToken, solo cambian este archivo y autenticacionServicio.ts.
import type { RespuestaAutenticacionApi, Usuario } from '@/tipos/autenticacion';

const CLAVE_TOKEN_RENOVACION = 'mfic.renovacion';

let tokenAcceso: string | null = null;
let usuarioActual: Usuario | null = null;

export function guardarTokens(respuesta: RespuestaAutenticacionApi): void {
  tokenAcceso = respuesta.accessToken;
  usuarioActual = respuesta.usuario;
  window.sessionStorage.setItem(CLAVE_TOKEN_RENOVACION, respuesta.refreshToken);
}

export function establecerUsuarioActual(usuario: Usuario | null): void {
  usuarioActual = usuario;
}

export function obtenerUsuarioActual(): Usuario | null {
  return usuarioActual;
}

export function obtenerTokenAcceso(): string | null {
  return tokenAcceso;
}

export function obtenerTokenRenovacion(): string | null {
  return window.sessionStorage.getItem(CLAVE_TOKEN_RENOVACION);
}

export function limpiarTokens(): void {
  tokenAcceso = null;
  usuarioActual = null;
  window.sessionStorage.removeItem(CLAVE_TOKEN_RENOVACION);
}
