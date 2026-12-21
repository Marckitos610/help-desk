// Consulta los tipos activos de un área y valida su respuesta antes de exponerlos al formulario.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { listaTiposIncidenciaCatalogoApiEsquema } from '@/esquemas/tipoIncidenciaEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { TipoIncidenciaCatalogo } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: GET /catalogos/tipos-incidencia?areaId= devuelve solo tipos activos.
export async function listarActivosPorArea(areaId: number): Promise<TipoIncidenciaCatalogo[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    const catalogos = simulacion.obtenerCatalogosSimulados();
    return listaTiposIncidenciaCatalogoApiEsquema.parse(
      catalogos.tiposIncidencia
        .filter((tipo) => tipo.activo && tipo.areaId === areaId)
        .map(({ id, areaId: idArea, nombre, descripcion }) => ({
          id,
          areaId: idArea,
          nombre,
          descripcion,
        })),
    );
  }

  const respuesta = await clienteHttp.get<unknown>(
    ENDPOINTS.catalogos.tiposIncidenciaPorArea(areaId),
  );
  return listaTiposIncidenciaCatalogoApiEsquema.parse(respuesta.data);
}
