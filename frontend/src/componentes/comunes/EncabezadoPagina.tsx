// Encabezado reutilizable para títulos de página y acciones responsivas.
import type { ReactNode } from 'react';

interface PropiedadesEncabezadoPagina {
  titulo: string;
  descripcion: string;
  acciones?: ReactNode;
}

export function EncabezadoPagina({ titulo, descripcion, acciones }: PropiedadesEncabezadoPagina) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descripcion}</p>
      </div>
      {acciones ? (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          {acciones}
        </div>
      ) : null}
    </header>
  );
}
