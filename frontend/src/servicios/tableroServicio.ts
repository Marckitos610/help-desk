// Obtiene y valida el resumen de tablero del backend o de la simulación de desarrollo.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import { peticionResumenApiEsquema } from '@/esquemas/peticionEsquema';
import { resumenTableroApiEsquema } from '@/esquemas/tableroEsquema';
import { obtenerUsuarioActual } from '@/servicios/almacenTokens';
import { clienteHttp } from '@/servicios/clienteHttp';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { obtenerResumen as obtenerResumenReporte } from '@/servicios/reportes/reportesServicio';
import type { EstadoPeticion, PeticionResumen } from '@/tipos/peticiones';
import type { ResumenTablero } from '@/tipos/tablero';

const respuestaPaginadaEsquema = z.object({
  content: z.array(peticionResumenApiEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});

function estaVencida(peticion: PeticionResumen): boolean {
  if (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') {
    return false;
  }
  return Date.parse(peticion.fechaVencimiento) < Date.now();
}

function estaProximaAVencer(peticion: PeticionResumen): boolean {
  if (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') {
    return false;
  }
  const restanteMs = Date.parse(peticion.fechaVencimiento) - Date.now();
  return restanteMs >= 0 && restanteMs <= 4 * 60 * 60 * 1000;
}

function esMismoMes(fechaIso: string): boolean {
  const fecha = new Date(fechaIso);
  const ahora = new Date();
  return fecha.getFullYear() === ahora.getFullYear() && fecha.getMonth() === ahora.getMonth();
}

function esHoy(fechaIso: string): boolean {
  const fecha = new Date(fechaIso);
  const ahora = new Date();
  return (
    fecha.getFullYear() === ahora.getFullYear() &&
    fecha.getMonth() === ahora.getMonth() &&
    fecha.getDate() === ahora.getDate()
  );
}

export async function obtenerResumenTablero(): Promise<ResumenTablero> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/tableroSimulado');
    return resumenTableroApiEsquema.parse(await simulacion.obtenerResumenTableroSimulado());
  }

  const usuario = obtenerUsuarioActual();
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
    params: { page: 0, size: 100, sort: 'createdAt,desc' },
  });
  const tickets = respuestaPaginadaEsquema.parse(respuesta.data).content;

  const propias = usuario ? tickets.filter((t) => t.solicitante.id === usuario.id) : tickets;
  const solicitante = {
    enCurso: propias.filter((t) => t.estado !== 'RESUELTA' && t.estado !== 'CERRADA').length,
    porConfirmar: propias.filter((t) => t.estado === 'RESUELTA').length,
    porEvaluar: propias.filter((t) => t.estado === 'RESUELTA').length,
    resueltasMes: propias.filter(
      (t) => (t.estado === 'RESUELTA' || t.estado === 'CERRADA') && esMismoMes(t.fechaActualizacion),
    ).length,
    recientes: propias.slice(0, 5),
  };

  let area: ResumenTablero['area'];
  if (usuario && (usuario.rol.esAreaOperativa || usuario.rol.alcanceGlobal)) {
    const ticketsArea = usuario.area
      ? tickets.filter((t) => t.area.id === usuario.area?.id)
      : tickets;
    const porEstado: Partial<Record<EstadoPeticion, number>> = {
      ABIERTA: 0,
      EN_PROCESO: 0,
      EN_ESPERA: 0,
      RESUELTA: 0,
      CERRADA: 0,
    };
    for (const ticket of ticketsArea) {
      porEstado[ticket.estado] = (porEstado[ticket.estado] ?? 0) + 1;
    }
    const urgentes = ticketsArea
      .filter((t) => estaVencida(t) || estaProximaAVencer(t))
      .sort((a, b) => Date.parse(a.fechaVencimiento) - Date.parse(b.fechaVencimiento))
      .slice(0, 5);

    area = {
      areaNombre: usuario.area?.nombre ?? 'Todas las áreas',
      porEstado,
      sinAsignar: ticketsArea.filter(
        (t) => t.responsable === null && t.estado !== 'RESUELTA' && t.estado !== 'CERRADA',
      ).length,
      asignadasAMi: ticketsArea.filter(
        (t) => t.responsable?.id === usuario.id && t.estado !== 'RESUELTA' && t.estado !== 'CERRADA',
      ).length,
      proximasAVencer: ticketsArea.filter((t) => estaProximaAVencer(t)).length,
      vencidas: ticketsArea.filter((t) => estaVencida(t)).length,
      resueltasHoy: ticketsArea.filter(
        (t) => (t.estado === 'RESUELTA' || t.estado === 'CERRADA') && esHoy(t.fechaActualizacion),
      ).length,
      urgentes,
    };
  }

  let global: ResumenTablero['global'];
  if (usuario?.rol.alcanceGlobal) {
    const ahora = new Date();
    const desde = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-01`;
    const hasta = ahora.toISOString().slice(0, 10);
    const [resumenReporte, areas] = await Promise.all([
      obtenerResumenReporte({ desde, hasta }),
      listarAreasActivas(),
    ]);

    const abiertas = tickets.filter((t) => t.estado !== 'RESUELTA' && t.estado !== 'CERRADA');
    const porArea = areas.map((a) => {
      const delArea = abiertas.filter((t) => t.area.id === a.id);
      return {
        areaId: a.id,
        areaNombre: a.nombre,
        abiertas: delArea.length,
        vencidas: delArea.filter((t) => estaVencida(t)).length,
      };
    });

    const mapaTendencia = new Map<string, { recibidas: number; resueltas: number }>();
    for (const t of tickets) {
      const fecha = t.fechaCreacion.slice(0, 10);
      const actualDia = mapaTendencia.get(fecha) ?? { recibidas: 0, resueltas: 0 };
      actualDia.recibidas += 1;
      if (t.estado === 'RESUELTA' || t.estado === 'CERRADA') {
        actualDia.resueltas += 1;
      }
      mapaTendencia.set(fecha, actualDia);
    }
    const tendencia = Array.from(mapaTendencia.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([fecha, valores]) => ({ fecha, ...valores }));

    global = {
      totalAbiertas: abiertas.length,
      vencidas: abiertas.filter((t) => estaVencida(t)).length,
      cumplimientoMes: resumenReporte.cumplimientoPorcentaje,
      tiempoPromedioResolucionHoras: resumenReporte.tiempoResolucionPromedioHoras,
      satisfaccionPromedio: resumenReporte.satisfaccionPromedio,
      porArea,
      tendencia,
    };
  }

  return resumenTableroApiEsquema.parse({ solicitante, area, global });
}
