// Resumen operativo de solicitudes vencidas y próximas a vencer.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { clienteHttp } from '@/servicios/clienteHttp';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import type { ResumenAlertasVencimiento } from '@/tipos/peticiones';

const resumenEsquema = z.object({
  vencidas: z.number().int().nonnegative(),
  porVencer: z.number().int().nonnegative(),
});

const paginaTicketsAlertaEsquema = z.object({
  content: z.array(
    z.object({
      vencido: z.boolean().optional(),
      porVencer: z.boolean().optional(),
    }),
  ),
});

export async function obtenerResumenAlertasVencimiento(): Promise<ResumenAlertasVencimiento> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const [autenticacion, peticiones] = await Promise.all([
      import('@/servicios/simulacion/autenticacionSimulada'),
      import('@/servicios/simulacion/peticionesSimuladas'),
    ]);
    const usuario = autenticacion.obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
    if (!usuario) return { vencidas: 0, porVencer: 0 };
    return resumenEsquema.parse(peticiones.obtenerResumenAlertasVencimientoSimulado(usuario.id));
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
    params: { page: 0, size: 100 },
  });
  const { content } = paginaTicketsAlertaEsquema.parse(respuesta.data);
  let vencidas = 0;
  let porVencer = 0;
  for (const item of content) {
    if (item.vencido) vencidas += 1;
    else if (item.porVencer) porVencer += 1;
  }
  return { vencidas, porVencer };
}
