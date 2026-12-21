// Contenedor común con ancho máximo y espaciado responsivo para las páginas.
import type { ReactNode } from 'react';

interface PropiedadesContenedorPagina {
  children: ReactNode;
  anchoCompleto?: boolean;
}

export function ContenedorPagina({ children, anchoCompleto = false }: PropiedadesContenedorPagina) {
  return (
    <div
      className={`mx-auto w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8 ${anchoCompleto ? '' : 'max-w-7xl'}`}
    >
      {children}
    </div>
  );
}
