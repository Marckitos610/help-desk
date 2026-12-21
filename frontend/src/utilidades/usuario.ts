// Funciones de presentación para nombres cortos, iniciales y adscripción de usuarios.
import type { Usuario } from '@/tipos/autenticacion';
import { obtenerEtiquetaRol } from '@/utilidades/roles';

export interface PartesNombre {
  nombres?: string | null;
  apellidoPaterno?: string | null;
  apellidoMaterno?: string | null;
}

function limpiarEspacios(texto?: string | null): string {
  return (texto ?? '').trim().replace(/\s+/g, ' ');
}

export function construirNombreCompleto({
  nombres,
  apellidoPaterno,
  apellidoMaterno,
}: PartesNombre): string {
  return [
    limpiarEspacios(nombres),
    limpiarEspacios(apellidoPaterno),
    limpiarEspacios(apellidoMaterno),
  ]
    .filter(Boolean)
    .join(' ');
}

export function separarNombreCompleto(nombreCompleto?: string | null): PartesNombre {
  const partes = limpiarEspacios(nombreCompleto).split(' ').filter(Boolean);
  if (partes.length === 0) {
    return { nombres: '', apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (partes.length === 1) {
    return { nombres: partes[0], apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (partes.length === 2) {
    return { nombres: partes[0], apellidoPaterno: partes[1], apellidoMaterno: '' };
  }

  // El backend debe enviar nombres y apellidos por separado para conservar apellidos compuestos.
  const indicePaterno = partes.length - 2;
  return {
    nombres: partes.slice(0, indicePaterno).join(' '),
    apellidoPaterno: partes[indicePaterno],
    apellidoMaterno: partes.slice(indicePaterno + 1).join(' '),
  };
}

export function formatearNombreCorto({
  nombres,
  apellidoPaterno,
  apellidoMaterno,
}: PartesNombre): string {
  // TODO: definir si las iniciales deben escribirse como "M.A" o "M.A.".
  const inicialesNombres = limpiarEspacios(nombres)
    .split(' ')
    .filter(Boolean)
    .map((parte) => `${parte.charAt(0).toLocaleUpperCase('es-MX')}.`);

  const apellidos = [limpiarEspacios(apellidoPaterno), limpiarEspacios(apellidoMaterno)].filter(
    Boolean,
  );

  return [inicialesNombres.join(''), ...apellidos].filter(Boolean).join(' ');
}

export function nombreCortoPersona(
  persona: PartesNombre & { nombreCompleto?: string | null },
): string {
  if (persona.nombres !== undefined || persona.apellidoPaterno !== undefined) {
    const formateado = formatearNombreCorto(persona);
    if (formateado) {
      return formateado;
    }
  }
  return formatearNombreCorto(separarNombreCompleto(persona.nombreCompleto));
}

export function iniciales(persona: PartesNombre | string): string {
  const partes = typeof persona === 'string' ? separarNombreCompleto(persona) : persona;
  const primerNombre = limpiarEspacios(partes.nombres).split(' ').filter(Boolean)[0] ?? '';
  const primerApellido =
    limpiarEspacios(partes.apellidoPaterno) || limpiarEspacios(partes.apellidoMaterno);

  const primeraLetra = primerNombre.charAt(0);
  const segundaLetra = primerApellido.charAt(0);
  return `${primeraLetra}${segundaLetra}`.toLocaleUpperCase('es-MX');
}

export function obtenerIniciales(nombreCompleto: string): string {
  return iniciales(nombreCompleto);
}

export function describirAdscripcion(usuario: Usuario): string {
  const etiquetaRol = obtenerEtiquetaRol(usuario.rol.nombre);
  if (!usuario.area || usuario.area.nombre === etiquetaRol) {
    return etiquetaRol;
  }

  return `${etiquetaRol} · ${usuario.area.nombre}`;
}
