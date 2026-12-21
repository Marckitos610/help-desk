// Etiquetas y utilidades compartidas para los roles del sistema y del contrato API.
import type { NombreRol } from '@/tipos/autenticacion';

export const NOMBRES_ROL = [
  'ADMIN',
  'SUPERVISOR',
  'AGENTE',
  'SOLICITANTE',
] as const satisfies readonly NombreRol[];

export const ETIQUETAS_ROL: Record<NombreRol, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  AGENTE: 'Agente',
  SOLICITANTE: 'Solicitante',
};

export function obtenerEtiquetaRol(nombre: NombreRol): string {
  return ETIQUETAS_ROL[nombre];
}

export function esRolAdministrador(nombre: NombreRol): boolean {
  return nombre === 'ADMIN';
}

export function esRolAlcanceGlobal(nombre: NombreRol): boolean {
  return (
    nombre === 'ADMIN' ||
    nombre === 'SUPERVISOR'
  );
}
