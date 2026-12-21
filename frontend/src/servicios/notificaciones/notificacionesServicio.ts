// Operaciones de notificaciones validadas contra el contrato de API v1.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  conteoNotificacionesApiEsquema,
  respuestaNotificacionesApiEsquema,
} from '@/esquemas/notificacionesEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import type {
  FiltrosNotificaciones,
  Notificacion,
  RespuestaNotificaciones,
  TipoNotificacion,
} from '@/tipos/notificaciones';

const respuestaBackendNotificacionesEsquema = z.object({
  noLeidasCount: z.number().int().nonnegative(),
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      ticketId: z.number().int().positive().nullable().optional(),
      folio: z.string().nullable().optional(),
      titulo: z.string(),
      mensaje: z.string(),
      leida: z.boolean(),
      createdAt: z.string().datetime({ offset: true }),
    }),
  ),
});

function inferirTipoNotificacion(titulo: string, mensaje: string): TipoNotificacion {
  const texto = `${titulo} ${mensaje}`.toLocaleLowerCase('es-MX');
  if (texto.includes('asignad')) return 'ASIGNACION';
  if (texto.includes('reenv')) return 'REENVIO_AREA';
  if (texto.includes('resuelta')) return 'PETICION_RESUELTA';
  if (texto.includes('por vencer') || texto.includes('próxim')) return 'PROXIMA_A_VENCER';
  if (texto.includes('vencid')) return 'VENCIDA';
  if (texto.includes('comentario')) return 'NUEVO_COMENTARIO';
  if (texto.includes('registrad')) return 'PETICION_REGISTRADA';
  return 'CAMBIO_ESTADO';
}

export async function listar(filtros: FiltrosNotificaciones): Promise<RespuestaNotificaciones> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/notificacionesSimuladas');
    return respuestaNotificacionesApiEsquema.parse(
      await simulacion.listar(filtros, obtenerTokenAcceso()),
    );
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.notificaciones.lista);
  const parsed = respuestaBackendNotificacionesEsquema.safeParse(respuesta.data);
  if (!parsed.success) {
    return respuestaNotificacionesApiEsquema.parse(respuesta.data);
  }

  const todas: Notificacion[] = parsed.data.items.map((item) => ({
    id: item.id,
    tipo: inferirTipoNotificacion(item.titulo, item.mensaje),
    titulo: item.titulo,
    mensaje: item.mensaje,
    folio: item.folio ?? null,
    fecha: item.createdAt,
    leida: item.leida,
  }));

  const filtradas = filtros.soloNoLeidas ? todas.filter((n) => !n.leida) : todas;
  const totalElements = filtradas.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;

  return {
    content: filtradas.slice(inicio, inicio + filtros.size),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: totalPages === 0 || filtros.page >= totalPages - 1,
  };
}

export async function obtenerConteo(): Promise<number> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/notificacionesSimuladas');
    return conteoNotificacionesApiEsquema.parse(
      await simulacion.obtenerConteo(obtenerTokenAcceso()),
    ).total;
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.notificaciones.lista);
  const parsed = respuestaBackendNotificacionesEsquema.safeParse(respuesta.data);
  if (parsed.success) {
    return parsed.data.noLeidasCount;
  }
  return conteoNotificacionesApiEsquema.parse(respuesta.data).total;
}

export async function marcarLeida(id: number): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/notificacionesSimuladas');
    await simulacion.marcarLeida(id, obtenerTokenAcceso());
    return;
  }

  await clienteHttp.patch(ENDPOINTS.notificaciones.leer(id));
}

export async function marcarTodasLeidas(): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/notificacionesSimuladas');
    await simulacion.marcarTodasLeidas(obtenerTokenAcceso());
    return;
  }

  await clienteHttp.patch(ENDPOINTS.notificaciones.leerTodas);
}
