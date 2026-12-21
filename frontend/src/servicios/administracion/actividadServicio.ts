// Consulta paginada del registro administrativo de actividad.
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { respuestaActividadEsquema } from '@/esquemas/sistemaEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { FiltrosActividad } from '@/tipos/sistema';

export async function listar(filtros: FiltrosActividad) {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/actividadSimulada');
    return respuestaActividadEsquema.parse(await simulacion.listarActividadSimulada(filtros));
  }
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracionSistema.actividad, {
    params: {
      desde: filtros.desde,
      hasta: filtros.hasta,
      usuarioId: filtros.usuarioId,
      accion: filtros.accion,
      pagina: filtros.pagina,
      tamano: filtros.tamano,
    },
  });
  return respuestaActividadEsquema.parse(respuesta.data);
}
