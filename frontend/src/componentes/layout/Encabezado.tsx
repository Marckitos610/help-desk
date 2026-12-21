// Encabezado fijo con migas de pan y accesos rápidos de la aplicación.
import { Fragment } from 'react';
import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/componentes/ui/breadcrumb';
import { Button } from '@/componentes/ui/button';
import { Separator } from '@/componentes/ui/separator';
import { SidebarTrigger } from '@/componentes/ui/sidebar';
import { MenuUsuario } from '@/componentes/layout/MenuUsuario';
import { CampanaNotificaciones } from '@/componentes/notificaciones/CampanaNotificaciones';
import { AlertaVencimientoCompacta } from '@/componentes/notificaciones/AlertaVencimientoCompacta';
import { BusquedaGlobal } from '@/componentes/busqueda/BusquedaGlobal';
import { ETIQUETAS_RUTA } from '@/configuracion/navegacion';

export function Encabezado() {
  const { pathname } = useLocation();
  const migas =
    ETIQUETAS_RUTA[pathname] ??
    (pathname.startsWith('/usuarios/') ? ['Personas', 'Perfil público'] : ['Tablero']);

  return (
    <header className="encabezado-aplicacion sticky top-0 z-30 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-border bg-card px-3 shadow-sm sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger aria-label="Mostrar u ocultar menú" />
        <Separator orientation="vertical" className="h-5" />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap overflow-hidden text-xs sm:text-sm">
            {migas.map((miga, indice) => (
              <Fragment key={`${miga}-${indice}`}>
                {indice > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem className="min-w-0">
                  {indice === migas.length - 1 ? (
                    <BreadcrumbPage className="truncate">{miga}</BreadcrumbPage>
                  ) : (
                    <span className="truncate">{miga}</span>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <BusquedaGlobal />

      <div className="flex shrink-0 items-center gap-1">
        <Button asChild size="sm" className="h-8">
          <Link to="/peticiones/nueva" aria-label="Nueva petición">
            <Plus aria-hidden="true" />
            <span className="hidden sm:inline">Nueva petición</span>
          </Link>
        </Button>

        <AlertaVencimientoCompacta />
        <CampanaNotificaciones />
        <MenuUsuario />
      </div>
    </header>
  );
}
