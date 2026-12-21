// Actualiza periódicamente el resumen operativo de vencimientos.
import { useQuery } from '@tanstack/react-query';
import { claves } from '@/configuracion/clavesConsulta';
import { obtenerResumenAlertasVencimiento } from '@/servicios/peticiones/alertasVencimientoServicio';

export function useAlertasVencimiento(habilitado: boolean) {
  return useQuery({
    queryKey: claves.peticiones.alertasVencimiento(),
    queryFn: obtenerResumenAlertasVencimiento,
    enabled: habilitado,
    refetchInterval: 60_000,
  });
}
