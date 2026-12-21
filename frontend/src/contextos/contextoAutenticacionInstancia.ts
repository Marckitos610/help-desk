// Instancia del contexto de autenticación separada del proveedor para preservar Fast Refresh.
import { createContext } from 'react';
import type {
  CredencialesInicioSesion,
  EstadoAutenticacion,
  NombreRol,
  Usuario,
} from '@/tipos/autenticacion';

export interface ValorContextoAutenticacion {
  usuario: Usuario | null;
  estado: EstadoAutenticacion;
  iniciarSesion: (credenciales: CredencialesInicioSesion) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  actualizarUsuario: (usuario: Usuario) => void;
  tieneRol: (...roles: NombreRol[]) => boolean;
}

export const ContextoAutenticacion = createContext<ValorContextoAutenticacion | null>(null);
