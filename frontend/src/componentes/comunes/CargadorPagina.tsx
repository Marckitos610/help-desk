// Esqueleto accesible para las páginas durante su carga diferida.
import { Skeleton } from '@/componentes/ui/skeleton';
import { LogoHelpDesk } from '@/componentes/marca/LogoHelpDesk';

export function CargadorPagina() {
  return (
    <div className="space-y-6" role="status" aria-label="Cargando contenido">
      <LogoHelpDesk size={28} conTexto />
      <div className="space-y-2">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, indice) => (
          <Skeleton key={indice} className="h-36 w-full rounded-lg" />
        ))}
      </div>
      <span className="sr-only">Cargando contenido</span>
    </div>
  );
}
