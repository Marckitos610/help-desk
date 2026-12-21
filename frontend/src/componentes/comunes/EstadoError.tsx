// Mensaje de error reutilizable con una acción explícita de reintento.
import { AlertCircle } from 'lucide-react';
import { Button } from '@/componentes/ui/button';

interface PropiedadesEstadoError {
  mensaje: string;
  onReintentar: () => void;
}

export function EstadoError({ mensaje, onReintentar }: PropiedadesEstadoError) {
  return (
    <section
      className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-lg border border-border px-6 py-8 text-center"
      role="alert"
    >
      <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
      <p className="max-w-lg text-sm text-muted-foreground">{mensaje}</p>
      <Button type="button" variant="outline" onClick={onReintentar}>
        Reintentar
      </Button>
    </section>
  );
}
