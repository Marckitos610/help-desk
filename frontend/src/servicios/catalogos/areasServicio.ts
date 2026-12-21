// Consulta las áreas disponibles para formularios mediante el catálogo o su simulación local.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  areaCatalogoApiEsquema,
  listaAreasCatalogoApiEsquema,
} from '@/esquemas/areaCatalogoEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { AreaCatalogo } from '@/tipos/catalogos';

export async function listarActivas(): Promise<AreaCatalogo[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/administracionSimulada');
    const areas = await simulacion.listarAreas();
    return listaAreasCatalogoApiEsquema.parse(
      areas.filter((area) => area.activo).map(({ id, nombre }) => ({ id, nombre })),
    );
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.catalogos.areas);
  return listaAreasCatalogoApiEsquema.parse(respuesta.data);
}

export { areaCatalogoApiEsquema };
