// Menú de cuenta con información del usuario y cierre de sesión.
import { useState } from 'react';
import { Bell, LogOut, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Link, useNavigate } from 'react-router';
import { Avatar, AvatarFallback, AvatarImage } from '@/componentes/ui/avatar';
import { Button } from '@/componentes/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { describirAdscripcion, obtenerIniciales } from '@/utilidades/usuario';
import { useApariencia } from '@/contextos/useApariencia';

export function MenuUsuario() {
  const navegar = useNavigate();
  const { usuario, cerrarSesion } = useAutenticacion();
  const { foto } = useApariencia();
  const [cerrando, setCerrando] = useState(false);

  if (!usuario) {
    return null;
  }

  async function manejarCerrarSesion() {
    if (cerrando) {
      return;
    }

    setCerrando(true);
    try {
      await cerrarSesion();
      navegar('/iniciar-sesion', { replace: true });
    } catch {
      toast.error('No fue posible cerrar la sesión. Intenta de nuevo.');
    } finally {
      setCerrando(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Menú de usuario"
          className="rounded-full"
        >
          <Avatar className="size-8">
            {foto ? <AvatarImage src={foto} alt="" /> : null}
            <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
              {obtenerIniciales(usuario.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium text-foreground">{usuario.nombreCompleto}</p>
          <p className="truncate text-xs text-muted-foreground">{usuario.correo}</p>
          <p className="mt-1 text-xs text-muted-foreground">{describirAdscripcion(usuario)}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/notificaciones">
            <Bell aria-hidden="true" />
            <span>Notificaciones</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/perfil">
            <UserRound aria-hidden="true" />
            <span>Mi perfil</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={cerrando} onSelect={manejarCerrarSesion}>
          <LogOut aria-hidden="true" />
          <span>Cerrar sesión</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
