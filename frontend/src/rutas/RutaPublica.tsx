// Guardia de ruta pública que redirige al tablero si el usuario ya tiene sesión activa.
import { Navigate, Outlet } from 'react-router';
import { CargadorPagina } from '@/componentes/comunes/CargadorPagina';
import { useAutenticacion } from '@/hooks/useAutenticacion';

// Estas protecciones son de experiencia de usuario; la autorización real la valida el backend.
export function RutaPublica() {
  const { estado } = useAutenticacion();

  if (estado === 'verificando') {
    return <CargadorPagina />;
  }

  if (estado === 'autenticado') {
    return <Navigate to="/tablero" replace />;
  }

  return <Outlet />;
}
