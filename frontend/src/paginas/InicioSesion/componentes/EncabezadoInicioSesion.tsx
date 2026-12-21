// Encabezado superior de la pantalla de inicio de sesión.
import { LogoHelpDesk } from '@/componentes/marca/LogoHelpDesk';

export function EncabezadoInicioSesion() {
  return (
    <header className="relative z-10 flex items-center justify-between px-6 py-5">
      <LogoHelpDesk size={32} conTexto />

      <p className="hidden text-xs text-muted-foreground md:block">
        Soporte técnico para empresas
      </p>
    </header>
  );
}
