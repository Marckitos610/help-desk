// Consulta el resumen del tablero y actualiza datos solo mientras la pestaña está visible.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerResumenTablero } from '@/servicios/tableroServicio';

export function useResumenTablero() {
  return useQuery({
    queryKey: claves.tablero.resumen(),
    queryFn: obtenerResumenTablero,
    refetchInterval: () => (document.visibilityState === 'visible' ? 120_000 : false),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
