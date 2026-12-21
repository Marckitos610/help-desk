// Retrasa la actualización de un valor hasta que el usuario deja de modificarlo.
import { useEffect, useState } from 'react';

export function useDebounce<T>(valor: T, retrasoMs: number): T {
  const [valorDebounceado, setValorDebounceado] = useState(valor);

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      setValorDebounceado(valor);
    }, retrasoMs);

    return () => {
      window.clearTimeout(temporizador);
    };
  }, [retrasoMs, valor]);

  return valorDebounceado;
}
