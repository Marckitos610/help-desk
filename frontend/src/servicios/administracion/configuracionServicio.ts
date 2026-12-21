// Lectura y actualización de parámetros generales y días inhábiles.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  configuracionGeneralEsquema,
  diaInhabilEsquema,
  tiemposObjetivoPorPrioridadEsquema,
} from '@/esquemas/sistemaEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { ConfiguracionGeneral, DiaInhabil } from '@/tipos/sistema';

export async function obtener(areaId: number | null = null): Promise<ConfiguracionGeneral> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    return configuracionGeneralEsquema
      .extend({
        areaId: z.number().nullable().optional(),
        origen: z.enum(['GENERAL', 'AREA']).optional(),
        usaConfiguracionPropia: z.boolean().optional(),
        tiemposObjetivoPorPrioridad: tiemposObjetivoPorPrioridadEsquema.optional(),
      })
      .parse(simulacion.obtenerConfiguracionSimulada(areaId));
  }
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracionSistema.configuracion, {
    params: areaId === null ? undefined : { areaId },
  });
  return configuracionGeneralEsquema.extend({
    areaId: z.number().nullable().optional(),
    origen: z.enum(['GENERAL', 'AREA']).optional(),
    usaConfiguracionPropia: z.boolean().optional(),
    tiemposObjetivoPorPrioridad: tiemposObjetivoPorPrioridadEsquema.optional(),
  }).parse(respuesta.data);
}

export async function guardar(
  datos: ConfiguracionGeneral,
  areaId: number | null = null,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    await simulacion.guardarConfiguracionSimulada(datos, areaId);
    return;
  }
  await clienteHttp.put(ENDPOINTS.administracionSistema.configuracion, datos, {
    params: areaId === null ? undefined : { areaId },
  });
}

export async function eliminarConfiguracionArea(areaId: number): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    await simulacion.eliminarConfiguracionAreaSimulada(areaId);
    return;
  }
  await clienteHttp.delete(ENDPOINTS.administracionSistema.configuracion, { params: { areaId } });
}

export async function aplicarConfiguracionATodas(): Promise<number> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    return simulacion.aplicarConfiguracionATodasSimulada();
  }
  const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.administracionSistema.aplicarConfiguracionATodas);
  return z.object({ afectadas: z.number().int().nonnegative() }).parse(respuesta.data).afectadas;
}

export async function agregarDiaInhabil(dia: DiaInhabil): Promise<DiaInhabil> {
  const validado = diaInhabilEsquema.parse(dia);
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    return (
      (await simulacion.agregarDiaInhabilSimulado(validado)).diasInhabiles.find(
        (elemento) => elemento.fecha === validado.fecha,
      ) ?? validado
    );
  }
  const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.administracionSistema.diasInhabiles, validado);
  return diaInhabilEsquema.parse(respuesta.data);
}

export async function eliminarDiaInhabil(fecha: string): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/configuracionSimulada');
    await simulacion.quitarDiaInhabilSimulado(fecha);
    return;
  }
  await clienteHttp.delete(ENDPOINTS.administracionSistema.diaInhabil(fecha));
}
