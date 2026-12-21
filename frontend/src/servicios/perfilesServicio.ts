// Consulta perfiles públicos con campos seguros y carga autenticada de sus imágenes.
import { perfilPublicoEsquema } from '@/esquemas/perfilPublicoEsquema';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { PerfilPublicoUsuario } from '@/tipos/autenticacion';

async function cargarImagen(url: string, signal?: AbortSignal): Promise<string> {
  const respuesta = await clienteHttp.get<Blob>(url, { responseType: 'blob', signal });
  return URL.createObjectURL(respuesta.data);
}

export async function obtenerPerfilPublico(
  usuarioId: number,
  signal?: AbortSignal,
): Promise<PerfilPublicoUsuario> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/perfilesSimulados');
    return perfilPublicoEsquema.parse(await simulacion.obtenerPerfilPublicoSimulado(usuarioId));
  }

  const respuesta = await clienteHttp.get<unknown>(
    ENDPOINTS.administracion.perfilPublicoUsuario(usuarioId),
    { signal },
  );
  const perfil = perfilPublicoEsquema.parse(respuesta.data);
  if (perfil.estado !== 'ACTIVO') return perfil;

  const [foto, portada] = await Promise.all([
    perfil.fotoDisponible
      ? cargarImagen(ENDPOINTS.administracion.fotoPublicaUsuario(usuarioId), signal)
      : Promise.resolve(perfil.foto ?? null),
    perfil.portadaComoArchivo
      ? cargarImagen(ENDPOINTS.administracion.portadaPublicaUsuario(usuarioId), signal)
      : Promise.resolve(perfil.portada),
  ]);
  return { ...perfil, foto, portada };
}
