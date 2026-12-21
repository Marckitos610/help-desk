// Página de error 404 para rutas inexistentes dentro de la aplicación.
import { Link } from 'react-router';
import { Button } from '@/componentes/ui/button';

export function PaginaNoEncontrada() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Error</p>
      <h1 className="mt-2 text-5xl font-semibold tracking-tight text-foreground">404</h1>
      <p className="mt-3 text-base text-muted-foreground">Página no encontrada</p>
      <Button asChild className="mt-6 transition-colors duration-150">
        <Link to="/tablero">Volver al inicio</Link>
      </Button>
    </main>
  );
}
