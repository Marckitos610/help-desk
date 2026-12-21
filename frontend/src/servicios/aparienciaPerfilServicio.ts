import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { clienteHttp } from '@/servicios/clienteHttp';

const aparienciaEsquema = z.object({
  fotoDisponible: z.boolean(),
  portadaComoArchivo: z.boolean(),
  portadaEstilo: z.string(),
});

export type AparienciaPersistida = z.infer<typeof aparienciaEsquema>;

export async function obtenerAparienciaPersistida(): Promise<AparienciaPersistida> {
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.perfil.apariencia);
  return aparienciaEsquema.parse(respuesta.data);
}

async function obtenerArchivo(ruta: string): Promise<Blob> {
  const respuesta = await clienteHttp.get<Blob>(ruta, { responseType: 'blob' });
  return respuesta.data;
}

export function obtenerFotoPersistida(): Promise<Blob> {
  return obtenerArchivo(ENDPOINTS.perfil.foto);
}

export function obtenerPortadaPersistida(): Promise<Blob> {
  return obtenerArchivo(ENDPOINTS.perfil.portada);
}

async function subirArchivo(ruta: string, archivo: File): Promise<void> {
  const datos = new FormData();
  datos.append('archivo', archivo);
  await clienteHttp.put(ruta, datos);
}

export function guardarFotoPersistida(archivo: File): Promise<void> {
  return subirArchivo(ENDPOINTS.perfil.foto, archivo);
}

export function guardarPortadaPersistida(archivo: File): Promise<void> {
  return subirArchivo(ENDPOINTS.perfil.portada, archivo);
}

export async function guardarEstiloPortadaPersistido(estilo: string): Promise<void> {
  await clienteHttp.put(ENDPOINTS.perfil.portadaEstilo, { estilo });
}

export async function eliminarFotoPersistida(): Promise<void> {
  await clienteHttp.delete(ENDPOINTS.perfil.foto);
}

export async function eliminarPortadaPersistida(): Promise<void> {
  await clienteHttp.delete(ENDPOINTS.perfil.portada);
}

export function usaSimulacionApariencia(): boolean {
  return import.meta.env.DEV && entorno.usarSimulacion;
}
