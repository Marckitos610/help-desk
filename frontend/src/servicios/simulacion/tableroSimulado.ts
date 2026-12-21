// Calcula las secciones simuladas del tablero a partir de las peticiones existentes.
import { format } from 'date-fns';
import { ORDEN_ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import { obtenerUsuarioAutenticadoSimulado } from '@/servicios/simulacion/autenticacionSimulada';
import * as peticionesSimuladas from '@/servicios/simulacion/peticionesSimuladas';
import type { EstadoPeticion, PeticionDetalle, PeticionResumen } from '@/tipos/peticiones';
import type { ResumenTablero, ResumenTableroGlobal } from '@/tipos/tablero';
import type { RespuestaPaginada } from '@/tipos/api';

const TAMANO_PAGINA_SIMULADA = 50;
const HORAS_PROXIMAS_A_VENCER = 24;

async function listarTodasLasPaginas(
  obtenerPagina: (pagina: number) => Promise<RespuestaPaginada<PeticionResumen>>,
): Promise<PeticionResumen[]> {
  const peticiones: PeticionResumen[] = [];
  let pagina = 0;
  let ultima = false;
  while (!ultima) {
    const respuesta = await obtenerPagina(pagina);
    peticiones.push(...respuesta.content);
    ultima = respuesta.last;
    pagina += 1;
  }
  return peticiones;
}

async function obtenerDetalles(
  peticiones: PeticionResumen[],
  token: string,
): Promise<Map<string, PeticionDetalle>> {
  const folios = [...new Set(peticiones.map((peticion) => peticion.folio))];
  const detalles = await Promise.all(
    folios.map((folio) => peticionesSimuladas.obtenerDetalleComoUsuarioSimulado(folio, token)),
  );
  return new Map(detalles.map((detalle) => [detalle.folio, detalle]));
}

function esActiva(peticion: PeticionResumen): boolean {
  return peticion.estado !== 'RESUELTA' && peticion.estado !== 'CERRADA';
}

function estaEnMesActual(fechaValor: string | null): boolean {
  if (!fechaValor) {
    return false;
  }
  const fecha = new Date(fechaValor);
  const ahora = new Date();
  return fecha.getFullYear() === ahora.getFullYear() && fecha.getMonth() === ahora.getMonth();
}

function obtenerResumenSolicitante(
  peticiones: PeticionResumen[],
  detalles: Map<string, PeticionDetalle>,
) {
  const recientes = [...peticiones]
    .sort(
      (primera, segunda) =>
        Date.parse(segunda.fechaActualizacion) - Date.parse(primera.fechaActualizacion),
    )
    .slice(0, 5);
  const detallesPropios = peticiones
    .map((peticion) => detalles.get(peticion.folio))
    .filter((detalle): detalle is PeticionDetalle => detalle !== undefined);
  return {
    enCurso: peticiones.filter(esActiva).length,
    porConfirmar: detallesPropios.filter((detalle) => detalle.permisos.puedeConfirmar).length,
    porEvaluar: detallesPropios.filter((detalle) => detalle.permisos.puedeEvaluar).length,
    resueltasMes: detallesPropios.filter((detalle) => estaEnMesActual(detalle.fechaResolucion))
      .length,
    recientes,
  };
}

function obtenerResumenArea(
  areaNombre: string,
  usuarioId: number,
  peticiones: PeticionResumen[],
  detalles: Map<string, PeticionDetalle>,
): NonNullable<ResumenTablero['area']> {
  const ahora = Date.now();
  const proximidadMs = HORAS_PROXIMAS_A_VENCER * 60 * 60 * 1000;
  const activas = peticiones.filter(esActiva);
  const vencidas = activas.filter((peticion) => Date.parse(peticion.fechaVencimiento) < ahora);
  const proximas = activas.filter((peticion) => {
    const vencimiento = Date.parse(peticion.fechaVencimiento);
    return vencimiento >= ahora && vencimiento <= ahora + proximidadMs;
  });
  const porEstado: Partial<Record<EstadoPeticion, number>> = {};
  for (const estado of ORDEN_ESTADOS_PETICION) {
    porEstado[estado] = peticiones.filter((peticion) => peticion.estado === estado).length;
  }

  return {
    areaNombre,
    porEstado,
    sinAsignar: activas.filter((peticion) => peticion.responsable === null).length,
    asignadasAMi: activas.filter((peticion) => peticion.responsable?.id === usuarioId).length,
    proximasAVencer: proximas.length,
    vencidas: vencidas.length,
    resueltasHoy: peticiones.filter((peticion) => {
      const fechaResolucion = detalles.get(peticion.folio)?.fechaResolucion;
      return (
        fechaResolucion !== null &&
        fechaResolucion !== undefined &&
        new Date(fechaResolucion).toDateString() === new Date().toDateString()
      );
    }).length,
    urgentes: [...vencidas, ...proximas]
      .sort(
        (primera, segunda) =>
          Date.parse(primera.fechaVencimiento) - Date.parse(segunda.fechaVencimiento),
      )
      .slice(0, 5),
  };
}

function obtenerResumenGlobal(
  peticiones: PeticionResumen[],
  detalles: Map<string, PeticionDetalle>,
): ResumenTableroGlobal {
  const ahora = Date.now();
  const vencidas = peticiones.filter(
    (peticion) => esActiva(peticion) && Date.parse(peticion.fechaVencimiento) < ahora,
  );
  const resueltas = peticiones
    .map((peticion) => detalles.get(peticion.folio))
    .filter(
      (detalle): detalle is PeticionDetalle & { fechaResolucion: string } =>
        detalle !== undefined && detalle.fechaResolucion !== null,
    );
  const resueltasMes = resueltas.filter((detalle) => estaEnMesActual(detalle.fechaResolucion));
  // Pendiente de confirmar con backend: cumplimiento compara el plazo objetivo con resoluciones del mes.
  // El tiempo promedio usa todos los casos resueltos.
  const cumplidasMes = resueltasMes.filter((detalle) => {
    const minutosTranscurridos =
      (Date.parse(detalle.fechaResolucion) - Date.parse(detalle.fechaCreacion)) / 60_000;
    return minutosTranscurridos <= detalle.prioridad.tiempoObjetivoMinutos;
  });
  const evaluaciones = [...detalles.values()]
    .map((detalle) => detalle.evaluacion?.calificacion)
    .filter((calificacion): calificacion is number => calificacion !== undefined);

  if (evaluaciones.length === 0) {
    throw new Error('No hay evaluaciones simuladas para calcular la satisfacción global.');
  }

  const duracionesHoras = resueltas.map(
    (detalle) =>
      (Date.parse(detalle.fechaResolucion) - Date.parse(detalle.fechaCreacion)) / 3_600_000,
  );
  const areas = new Map<number, ResumenTableroGlobal['porArea'][number]>();
  for (const peticion of peticiones) {
    const area = areas.get(peticion.area.id) ?? {
      areaId: peticion.area.id,
      areaNombre: peticion.area.nombre,
      abiertas: 0,
      vencidas: 0,
    };
    if (esActiva(peticion)) {
      area.abiertas += 1;
      if (Date.parse(peticion.fechaVencimiento) < ahora) {
        area.vencidas += 1;
      }
    }
    areas.set(peticion.area.id, area);
  }

  const tendencia: ResumenTableroGlobal['tendencia'] = [];
  const hoy = new Date();
  for (let desplazamiento = 13; desplazamiento >= 0; desplazamiento -= 1) {
    const fechaDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - desplazamiento);
    const inicio = fechaDia.getTime();
    const finDia = new Date(
      fechaDia.getFullYear(),
      fechaDia.getMonth(),
      fechaDia.getDate() + 1,
    ).getTime();
    tendencia.push({
      fecha: format(fechaDia, 'yyyy-MM-dd'),
      recibidas: peticiones.filter((peticion) => {
        const creacion = Date.parse(peticion.fechaCreacion);
        return creacion >= inicio && creacion < finDia;
      }).length,
      resueltas: resueltas.filter((detalle) => {
        const resolucion = Date.parse(detalle.fechaResolucion);
        return resolucion >= inicio && resolucion < finDia;
      }).length,
    });
  }

  return {
    totalAbiertas: peticiones.filter(esActiva).length,
    vencidas: vencidas.length,
    cumplimientoMes:
      resueltasMes.length === 0 ? 0 : (cumplidasMes.length / resueltasMes.length) * 100,
    tiempoPromedioResolucionHoras:
      duracionesHoras.length === 0
        ? 0
        : duracionesHoras.reduce((total, duracion) => total + duracion, 0) / duracionesHoras.length,
    satisfaccionPromedio:
      evaluaciones.reduce((total, calificacion) => total + calificacion, 0) / evaluaciones.length,
    porArea: [...areas.values()].sort((primera, segunda) =>
      primera.areaNombre.localeCompare(segunda.areaNombre, 'es-MX'),
    ),
    tendencia,
  };
}

// Pendiente de confirmar con backend: "próximas a vencer" se simula como vencimiento dentro de 24 horas.
export async function obtenerResumenTableroSimulado(): Promise<ResumenTablero> {
  const token = obtenerTokenAcceso();
  const usuario = obtenerUsuarioAutenticadoSimulado(token);
  if (!token || !usuario) {
    throw new Error('No hay un usuario simulado autenticado para el tablero.');
  }

  const peticionesPropias = await listarTodasLasPaginas((pagina) =>
    peticionesSimuladas.listarMiasComoUsuarioSimulado(
      { page: pagina, size: TAMANO_PAGINA_SIMULADA, grupoEstado: 'TODAS' },
      token,
    ),
  );
  const esGlobal = usuario.rol.alcanceGlobal;
  let peticionesArea: PeticionResumen[] = [];
  let peticionesGlobales: PeticionResumen[] = [];
  if (usuario.rol.esAreaOperativa) {
    if (!usuario.area) {
      throw new Error('El usuario operativo simulado no tiene un área asignada.');
    }
    peticionesArea = await listarTodasLasPaginas((pagina) =>
      peticionesSimuladas.listarBandejaComoUsuarioSimulado(
        {
          page: pagina,
          size: TAMANO_PAGINA_SIMULADA,
          ...(usuario.rol.alcanceGlobal && usuario.area ? { areaId: usuario.area.id } : {}),
        },
        token,
      ),
    );
  }
  if (esGlobal) {
    peticionesGlobales = await listarTodasLasPaginas((pagina) =>
      peticionesSimuladas.listarTodas({
        page: pagina,
        size: TAMANO_PAGINA_SIMULADA,
      }),
    );
  }

  const todasLasPeticiones = [
    ...new Map(
      [...peticionesPropias, ...peticionesArea, ...peticionesGlobales].map((peticion) => [
        peticion.folio,
        peticion,
      ]),
    ).values(),
  ];
  const detalles = await obtenerDetalles(todasLasPeticiones, token);
  const resumen: ResumenTablero = {
    solicitante: obtenerResumenSolicitante(peticionesPropias, detalles),
  };

  if (usuario.rol.esAreaOperativa && usuario.area) {
    resumen.area = obtenerResumenArea(usuario.area.nombre, usuario.id, peticionesArea, detalles);
  }
  if (esGlobal) {
    resumen.global = obtenerResumenGlobal(peticionesGlobales, detalles);
  }
  return resumen;
}
