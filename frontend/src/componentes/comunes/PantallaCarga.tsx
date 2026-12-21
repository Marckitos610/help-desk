// Pantalla de carga de empresa mostrada mientras se verifica la sesión activa del usuario.
import { Loader2 } from 'lucide-react';

export function PantallaCarga() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-foreground"
    >
      <Loader2 className="h-6 w-6 animate-spin text-foreground" aria-hidden="true" />
      <p className="text-sm font-medium text-muted-foreground">Verificando sesión</p>
    </div>
  );
}
