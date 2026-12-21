// Página pública de inicio de sesión sobre un fondo claro con ilustración de colaboración.
import { EncabezadoInicioSesion } from '@/paginas/InicioSesion/componentes/EncabezadoInicioSesion';
import { PieInicioSesion } from '@/paginas/InicioSesion/componentes/PieInicioSesion';
import { TarjetaInicioSesion } from '@/paginas/InicioSesion/componentes/TarjetaInicioSesion';
import { FondoAnimadoInicioSesion } from '@/paginas/InicioSesion/componentes/FondoAnimadoInicioSesion';

export function PaginaInicioSesion() {
  return (
    <div className="relative flex min-h-svh flex-col bg-gradient-to-br from-background to-accent text-foreground">
      <div className="fondo-cuadricula pointer-events-none absolute inset-0" aria-hidden="true" />
      <FondoAnimadoInicioSesion />

      <EncabezadoInicioSesion />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <TarjetaInicioSesion />
      </main>

      <PieInicioSesion />
    </div>
  );
}
