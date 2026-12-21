// Carga de forma diferida el menú y los diálogos de acciones operativas.
import { lazy, Suspense } from 'react';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import type { PeticionDetalle, PeticionResumen } from '@/tipos/peticiones';

const BarraAccionesDiferida = lazy(async () => {
  const { BarraAccionesOperativas } =
    await import('@/componentes/peticiones/BarraAccionesOperativas');
  return { default: BarraAccionesOperativas };
});

interface PropiedadesAccionesPeticionDiferidas {
  peticion: PeticionDetalle | PeticionResumen;
  compacto?: boolean;
}

export function AccionesPeticionDiferidas({
  peticion,
  compacto = false,
}: PropiedadesAccionesPeticionDiferidas) {
  return (
    <Suspense
      fallback={
        <BotonAccionesFila etiqueta={`Acciones de la petición ${peticion.folio}`} disabled />
      }
    >
      <BarraAccionesDiferida peticion={peticion} compacto={compacto} />
    </Suspense>
  );
}
