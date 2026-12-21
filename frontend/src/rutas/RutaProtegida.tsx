// Guardia visual que protege rutas por sesión y rol sin sustituir la autorización del backend.
import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router';
import { CargadorPagina } from '@/componentes/comunes/CargadorPagina';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import type { NombreRol } from '@/tipos/autenticacion';

const PaginaSinPermisoDiferida = lazy(async () => {
  const { PaginaSinPermiso } = await import('@/paginas/SinPermiso/PaginaSinPermiso');
  return { default: PaginaSinPermiso };
});

interface PropiedadesRutaProtegida {
  children?: ReactNode;
  roles?: NombreRol[];
  soloAreaOperativa?: boolean;
  rolesOAreaOperativa?: NombreRol[];
}

export function RutaProtegida({
  children,
  roles,
  soloAreaOperativa = false,
  rolesOAreaOperativa,
}: PropiedadesRutaProtegida) {
  const { estado, usuario } = useAutenticacion();

  if (estado === 'verificando') {
    return <CargadorPagina />;
  }

  if (estado !== 'autenticado' || !usuario) {
    return <Navigate to="/iniciar-sesion" replace />;
  }

  if (
    (roles !== undefined && !roles.includes(usuario.rol.nombre)) ||
    (soloAreaOperativa && !usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal) ||
    (rolesOAreaOperativa !== undefined &&
      !usuario.rol.esAreaOperativa &&
      !usuario.rol.alcanceGlobal &&
      !rolesOAreaOperativa.includes(usuario.rol.nombre))
  ) {
    return (
      <Suspense fallback={<CargadorPagina />}>
        <PaginaSinPermisoDiferida />
      </Suspense>
    );
  }

  return children ?? <Outlet />;
}
