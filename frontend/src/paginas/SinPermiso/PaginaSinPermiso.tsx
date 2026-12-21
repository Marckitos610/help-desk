// Aviso accesible para sesiones autenticadas sin permiso de acceso al módulo.
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/componentes/ui/button';

export function PaginaSinPermiso() {
  return (
    <section className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <ShieldAlert className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-2xl font-semibold tracking-tight">No tienes acceso a esta sección</h1>
      <Button asChild>
        <Link to="/tablero">Volver al tablero</Link>
      </Button>
    </section>
  );
}
