// Lectura y actualización de la descripción visible del perfil personal.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { usuarioApiEsquema } from '@/esquemas/autenticacionApiEsquema';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { Usuario } from '@/tipos/autenticacion';

const descripcionEsquema = z
  .string()
  .max(160)
  .refine((valor) => valor === valor.trim(), 'No uses espacios al inicio o al final.')
  .refine((valor) => !/[\r\n]/.test(valor), 'La descripción debe ser una sola línea.')
  .nullable();

export async function actualizarDescripcionPerfil(descripcion: string | null): Promise<Usuario> {
  const datos = { descripcion: descripcionEsquema.parse(descripcion) };
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/perfilesSimulados');
    return usuarioApiEsquema.parse(await simulacion.actualizarDescripcionPerfilSimulada(datos));
  }
  const respuesta = await clienteHttp.put<unknown>(ENDPOINTS.perfil.actualizar, datos);
  return usuarioApiEsquema.parse(respuesta.data);
}
