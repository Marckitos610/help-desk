// Busca resultados simulados respetando el alcance de peticiones y personas del usuario.
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import {
  obtenerCatalogosSimulados,
  obtenerUsuariosAdministrativosSimulados,
} from '@/servicios/simulacion/administracionSimulada';
import { obtenerUsuarioAutenticadoSimulado } from '@/servicios/simulacion/autenticacionSimulada';
import { obtenerPeticionesSimuladasParaBusqueda } from '@/servicios/simulacion/peticionesSimuladas';
import { obtenerAparienciaPerfil } from '@/servicios/aparienciaMemoria';
import type { ResultadosBusqueda } from '@/tipos/busqueda';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-MX');
}

export function buscarSimulada(consulta: string, signal?: AbortSignal): ResultadosBusqueda {
  signal?.throwIfAborted();
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (!usuario) throw Object.assign(new Error('La sesión no está disponible.'), { status: 401 });
  const termino = normalizar(consulta.trim());
  const tieneAlcanceGlobal = usuario.rol.alcanceGlobal;
  const peticionesVisibles = obtenerPeticionesSimuladasParaBusqueda().filter(
    (peticion) =>
      tieneAlcanceGlobal ||
      peticion.solicitante.id === usuario.id ||
      (usuario.rol.esAreaOperativa && usuario.area?.id === peticion.area.id),
  );
  const buscarFolio = /^[a-z]{0,6}[-/]?\d/i.test(consulta.trim());
  const peticiones = peticionesVisibles
    .filter((peticion) =>
      normalizar(
        `${peticion.folio} ${peticion.asunto} ${peticion.estado} ${peticion.area.nombre}`,
      ).includes(termino),
    )
    .sort((primera, segunda) => {
      if (!buscarFolio) return 0;
      const rango = (folio: string) =>
        normalizar(folio) === termino ? 0 : normalizar(folio).startsWith(termino) ? 1 : 2;
      return rango(primera.folio) - rango(segunda.folio);
    })
    .slice(0, 5)
    .map((peticion) => ({
      folio: peticion.folio,
      asunto: peticion.asunto,
      estado: peticion.estado,
      areaId: peticion.area.id,
      areaNombre: peticion.area.nombre,
    }));

  const areasActivas = obtenerCatalogosSimulados().areas.filter(
    (area) => area.activo && (tieneAlcanceGlobal || area.id === usuario.area?.id),
  );
  const areas = areasActivas
    .filter((area) => normalizar(area.nombre).includes(termino))
    .slice(0, 5)
    .map((area) => ({
      id: area.id,
      nombre: area.nombre,
      peticionesAbiertas: peticionesVisibles.filter(
        (peticion) =>
          peticion.area.id === area.id && !['RESUELTA', 'CERRADA'].includes(peticion.estado),
      ).length,
    }));

  const personas = obtenerUsuariosAdministrativosSimulados()
    .filter(
      (persona) =>
        persona.activo &&
        (tieneAlcanceGlobal ||
          (persona.rol.esAreaOperativa && persona.area?.id === usuario.area?.id)) &&
        normalizar(
          `${persona.nombreCompleto} ${persona.area?.nombre ?? ''} ${persona.rol.nombre}`,
        ).includes(termino),
    )
    .slice(0, 5)
    .map((persona) => ({
      id: persona.id,
      nombres: persona.nombres,
      apellidoPaterno: persona.apellidoPaterno,
      apellidoMaterno: persona.apellidoMaterno ?? null,
      nombreCompleto: persona.nombreCompleto,
      rol: persona.rol,
      area: persona.area,
      foto: obtenerAparienciaPerfil(persona.id).foto,
    }));
  signal?.throwIfAborted();
  return { peticiones, areas, personas };
}
