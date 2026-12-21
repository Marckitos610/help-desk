// Presentación reutilizable para módulos que aún no tienen funcionalidad.
interface PropiedadesPaginaEnConstruccion {
  titulo: string;
  descripcion: string;
}

export function PaginaEnConstruccion({ titulo, descripcion }: PropiedadesPaginaEnConstruccion) {
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descripcion}</p>
      </header>
      <div className="flex min-h-44 items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
        <p className="text-sm text-muted-foreground">Módulo en desarrollo</p>
      </div>
    </section>
  );
}
