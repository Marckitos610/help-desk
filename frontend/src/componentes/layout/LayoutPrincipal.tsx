// Estructura común de navegación y contenido para las páginas autenticadas.
import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { useLocation } from 'react-router';
import { CargadorPagina } from '@/componentes/comunes/CargadorPagina';
import { ContenedorPagina } from '@/componentes/comunes/ContenedorPagina';
import { SidebarInset, SidebarProvider } from '@/componentes/ui/sidebar';
import { BarraLateral } from '@/componentes/layout/BarraLateral';
import { Encabezado } from '@/componentes/layout/Encabezado';
import { ProveedorApariencia } from '@/contextos/ContextoApariencia';
import { useAutenticacion } from '@/hooks/useAutenticacion';

export function LayoutPrincipal() {
  const { pathname } = useLocation();
  const { usuario } = useAutenticacion();
  return (
    <ProveedorApariencia key={usuario?.id ?? -1} usuarioId={usuario?.id ?? -1}>
      <SidebarProvider defaultOpen>
        <BarraLateral />
        <SidebarInset>
          <Encabezado />
          <main className="min-w-0 flex-1">
            <ContenedorPagina anchoCompleto={pathname === '/bandeja'}>
              <Suspense fallback={<CargadorPagina />}>
                <Outlet />
              </Suspense>
            </ContenedorPagina>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </ProveedorApariencia>
  );
}
