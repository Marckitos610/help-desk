// Consulta las prioridades activas del catálogo compartido con validación de respuesta.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { listaPrioridadesCatalogoApiEsquema } from '@/esquemas/prioridadEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { PrioridadCatalogo } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: GET /catalogos/prioridades devuelve solo prioridades activas.
export async function listarActivas(): Promise<PrioridadCatalogo[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    const catalogos = simulacion.obtenerCatalogosSimulados();
    return listaPrioridadesCatalogoApiEsquema.parse(
      catalogos.prioridades
        .filter((prioridad) => prioridad.activo)
        .map(({ id, nombre, colorHex, tiempoObjetivoMinutos }) => ({
          id,
          nombre,
          colorHex,
          tiempoObjetivoMinutos,
        })),
    );
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.catalogos.prioridades);
  return listaPrioridadesCatalogoApiEsquema.parse(respuesta.data);
}
