// Botón y menú compacto de acciones por fila reutilizable en tablas y tarjetas.
import type { ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu';

interface PropiedadesBotonAccionesFila {
  etiqueta: string;
  children?: ReactNode;
  disabled?: boolean;
}

export function BotonAccionesFila({
  etiqueta,
  children,
  disabled = false,
}: PropiedadesBotonAccionesFila) {
  const boton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground hover:bg-accent hover:text-foreground"
      aria-label={etiqueta}
      disabled={disabled}
    >
      <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
    </Button>
  );

  if (disabled || !children) {
    return boton;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{boton}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}
