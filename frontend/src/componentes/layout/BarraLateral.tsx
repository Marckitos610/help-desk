// Barra lateral con navegación filtrada por rol y adaptación a móvil.
import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, useLocation } from 'react-router';
import { Avatar, AvatarFallback } from '@/componentes/ui/avatar';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/componentes/ui/sidebar';
import { NAVEGACION } from '@/configuracion/navegacion';
import { LogoHelpDesk } from '@/componentes/marca/LogoHelpDesk';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { describirAdscripcion, obtenerIniciales } from '@/utilidades/usuario';

export function BarraLateral() {
  const clienteConsultas = useQueryClient();
  const { usuario } = useAutenticacion();
  const { isMobile, setOpenMobile } = useSidebar();
  const { pathname } = useLocation();

  if (!usuario) {
    return null;
  }

  const gruposVisibles = NAVEGACION.map((grupo) => ({
    ...grupo,
    elementos: grupo.elementos.filter((elemento) => elemento.visible(usuario)),
  })).filter((grupo) => grupo.elementos.length > 0);
  const adscripcion = describirAdscripcion(usuario);

  return (
    <Sidebar className="barra-lateral-aplicacion" collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        <Link
          to="/tablero"
          aria-label="Ir al tablero y actualizar"
          className="flex min-w-0 cursor-pointer items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center"
          onClick={() => {
            // La invalidación conserva la sesión en memoria y actualiza los datos activos sin recargar el documento.
            void clienteConsultas.invalidateQueries();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            if (isMobile) setOpenMobile(false);
          }}
        >
          <div className="min-w-0">
            <LogoHelpDesk conTexto />
            <p className="truncate pl-10 text-xs text-muted-foreground">Soporte técnico</p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {gruposVisibles.map((grupo) => (
          <SidebarGroup key={grupo.etiqueta}>
            <SidebarGroupLabel>{grupo.etiqueta}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {grupo.elementos.map((elemento) => {
                  const Icono = elemento.icono;
                  return (
                    <SidebarMenuItem key={elemento.ruta}>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname === elemento.ruta}
                        tooltip={elemento.etiqueta}
                        className="data-[active=true]:rounded-l-none data-[active=true]:border-l-[3px] data-[active=true]:border-l-primary"
                      >
                        <NavLink
                          to={elemento.ruta}
                          end
                          onClick={() => {
                            if (isMobile) {
                              setOpenMobile(false);
                            }
                          }}
                        >
                          <Icono aria-hidden="true" />
                          <span>{elemento.etiqueta}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div
          role="group"
          aria-label={`${usuario.nombreCompleto}, ${adscripcion}`}
          className="flex min-w-0 items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
        >
          <Avatar className="size-8 shrink-0">
            <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
              {obtenerIniciales(usuario.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-medium">{usuario.nombreCompleto}</p>
            <p className="truncate text-xs text-muted-foreground">{adscripcion}</p>
          </div>
        </div>
      </SidebarFooter>

      <SidebarRail aria-label="Expandir o contraer menú" title="Expandir o contraer menú" />
    </Sidebar>
  );
}
