// Consulta el buscador global con cancelación y validación de resultados.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { resultadosBusquedaEsquema } from '@/esquemas/busquedaEsquema';
import { peticionResumenApiEsquema } from '@/esquemas/peticionEsquema';
import { usuarioAdminApiEsquema } from '@/esquemas/usuarioAdminEsquema';
import { esRolAdministrador } from '@/utilidades/roles';
import { obtenerUsuarioActual } from '@/servicios/almacenTokens';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { clienteHttp } from '@/servicios/clienteHttp';
import type { ResultadosBusqueda } from '@/tipos/busqueda';

const respuestaPaginadaEsquema = z.object({
  content: z.array(peticionResumenApiEsquema),
});

export async function buscar(consulta: string, signal?: AbortSignal): Promise<ResultadosBusqueda> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/busquedaSimulada');
    return resultadosBusquedaEsquema.parse(simulacion.buscarSimulada(consulta, signal));
  }

  const termino = consulta.trim().toLocaleLowerCase('es-MX');
  const actual = obtenerUsuarioActual();
  const puedeVerUsuarios = Boolean(actual && esRolAdministrador(actual.rol.nombre));

  const [respTickets, areas, respUsuarios] = await Promise.all([
    clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
      params: { search: consulta.trim(), page: 0, size: 5 },
      signal,
    }),
    listarAreasActivas(),
    puedeVerUsuarios
      ? clienteHttp.get<unknown>(ENDPOINTS.administracion.usuarios, { signal }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const peticiones = respuestaPaginadaEsquema
    .parse(respTickets.data)
    .content.slice(0, 5)
    .map((p) => ({
      folio: p.folio,
      asunto: p.asunto,
      estado: p.estado,
      areaId: p.area.id,
      areaNombre: p.area.nombre,
    }));

  const areasCoincidentes = areas
    .filter((a) => a.nombre.toLocaleLowerCase('es-MX').includes(termino))
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      nombre: a.nombre,
      peticionesAbiertas: 0,
    }));

  const personas =
    respUsuarios && Array.isArray(respUsuarios.data)
      ? z
          .array(usuarioAdminApiEsquema)
          .parse(respUsuarios.data)
          .filter((u) =>
            `${u.nombreCompleto} ${u.correo}`.toLocaleLowerCase('es-MX').includes(termino),
          )
          .slice(0, 5)
          .map((u) => ({
            id: u.id,
            nombres: u.nombres,
            apellidoPaterno: u.apellidoPaterno,
            apellidoMaterno: u.apellidoMaterno ?? null,
            nombreCompleto: u.nombreCompleto,
            rol: u.rol,
            area: u.area,
            foto: null,
          }))
      : [];

  return resultadosBusquedaEsquema.parse({
    peticiones,
    areas: areasCoincidentes,
    personas,
  });
}
