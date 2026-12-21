// Detecta el breakpoint móvil para adaptar componentes de navegación.
import * as React from 'react';

const ANCHO_MOVIL_PX = 768;

export function useEsMovil() {
  const [esMovil, setEsMovil] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const consultaMedios = window.matchMedia(`(max-width: ${ANCHO_MOVIL_PX - 1}px)`);
    const actualizarEstado = () => {
      setEsMovil(window.innerWidth < ANCHO_MOVIL_PX);
    };
    consultaMedios.addEventListener('change', actualizarEstado);
    actualizarEstado();
    return () => consultaMedios.removeEventListener('change', actualizarEstado);
  }, []);

  return Boolean(esMovil);
}
