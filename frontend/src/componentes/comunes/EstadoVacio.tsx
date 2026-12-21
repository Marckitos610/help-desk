// Estado vacío reutilizable con ícono y acción opcional.
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PropiedadesEstadoVacio {
  icono: LucideIcon;
  titulo: string;
  descripcion: string;
  accion?: ReactNode;
}

export function EstadoVacio({ icono: Icono, titulo, descripcion, accion }: PropiedadesEstadoVacio) {
  return (
    <section className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <Icono className="size-8 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1">
        <h2 className="font-medium">{titulo}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{descripcion}</p>
      </div>
      {accion}
    </section>
  );
}
