// Simulación local de reportes a partir de peticiones, bitácoras y evaluaciones existentes.
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInHours,
  endOfDay,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import { obtenerUsuarioAutenticadoSimulado } from '@/servicios/simulacion/autenticacionSimulada';
import * as peticionesSimuladas from '@/servicios/simulacion/peticionesSimuladas';
import { aaaaMmDdAFecha, fechaAAaaaMmDd } from '@/utilidades/fechas';
import { crearCsv } from '@/utilidades/csv';
import type {
  ComentarioPeticion,
  MovimientoBitacora,
  PeticionDetalle,
  PeticionResumen,
} from '@/tipos/peticiones';
import type {
  AgrupacionReporte,
  CargaResponsableReporte,
  FiltrosReportes,
  FormatoReporte,
  FrecuentesReporte,
  ResultadoExportacionReporte,
  SeccionReporte,
  SatisfaccionReporte,
  ResumenReporte,
} from '@/tipos/reportes';

interface PeticionReportable {
  peticion: PeticionResumen;
  detalle: PeticionDetalle;
  bitacora: MovimientoBitacora[];
  comentarios: ComentarioPeticion[];
}

interface DatosBaseReportes {
  token: string;
  actualizado: number;
  peticiones: PeticionReportable[];
}

const DURACION_CACHE_MS = 5 * 60_000;
let datosBaseCache: DatosBaseReportes | undefined;
let cargaBaseEnCurso: { token: string; promesa: Promise<DatosBaseReportes> } | undefined;

function crearErrorSimulado(status: number, mensaje: string): Error & { status: number } {
  return Object.assign(new Error(mensaje), { status });
}

function obtenerContextoAutorizado(): {
  token: string;
  areaId?: number;
} {
  const token = obtenerTokenAcceso();
  const usuario = obtenerUsuarioAutenticadoSimulado(token);
  if (!token || !usuario) {
    throw crearErrorSimulado(401, 'La sesión ya no es válida.');
  }
  if (!usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal) {
    throw crearErrorSimulado(403, 'No tienes permisos para consultar reportes.');
  }
  return {
    token,
    ...(usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal && usuario.area
      ? { areaId: usuario.area.id }
      : {}),
  };
}

async function cargarDatosBase(token: string): Promise<DatosBaseReportes> {
  const respuesta = await peticionesSimuladas.listarTodas({ page: 0, size: 200 });
  const usuario = obtenerUsuarioAutenticadoSimulado(token);
  if (!usuario) {
    throw crearErrorSimulado(401, 'La sesión ya no es válida.');
  }
  const visibles = respuesta.content.filter(
    (peticion) =>
      usuario.rol.alcanceGlobal ||
      !usuario.rol.esAreaOperativa ||
      peticion.area.id === usuario.area?.id,
  );
  const datos = await Promise.all(
    visibles.map(async (peticion): Promise<PeticionReportable> => {
      const [detalle, bitacora, comentarios] = await Promise.all([
        peticionesSimuladas.obtenerDetalleComoUsuarioSimulado(peticion.folio, token),
        peticionesSimuladas.listarBitacoraComoUsuarioSimulado(peticion.folio, token),
        peticionesSimuladas.listarComentariosComoUsuarioSimulado(peticion.folio, token),
      ]);
      return { peticion, detalle, bitacora, comentarios };
    }),
  );
  return { token, actualizado: Date.now(), peticiones: datos };
}

async function obtenerDatosBase(): Promise<DatosBaseReportes> {
  const { token } = obtenerContextoAutorizado();
  if (
    datosBaseCache?.token === token &&
    Date.now() - datosBaseCache.actualizado < DURACION_CACHE_MS
  ) {
    return datosBaseCache;
  }
  if (cargaBaseEnCurso?.token === token) {
    return cargaBaseEnCurso.promesa;
  }
  const promesa = cargarDatosBase(token)
    .then((datos) => {
      datosBaseCache = datos;
      cargaBaseEnCurso = undefined;
      return datos;
    })
    .catch((error: unknown) => {
      cargaBaseEnCurso = undefined;
      throw error;
    });
  cargaBaseEnCurso = { token, promesa };
  return promesa;
}

function obtenerIntervalo(filtros: FiltrosReportes): { desde: Date; hasta: Date } {
  const desde = aaaaMmDdAFecha(filtros.desde);
  const hasta = aaaaMmDdAFecha(filtros.hasta);
  if (!desde || !hasta || desde > hasta) {
    throw new Error('El periodo de reportes no es válido.');
  }
  return { desde: startOfDay(desde), hasta: endOfDay(hasta) };
}

function aplicarFiltros(
  peticiones: PeticionReportable[],
  filtros: FiltrosReportes,
  usuarioAreaId?: number,
): PeticionReportable[] {
  const { hasta } = obtenerIntervalo(filtros);
  const areaId = usuarioAreaId ?? filtros.areaId;
  return peticiones.filter(
    ({ peticion }) =>
      new Date(peticion.fechaCreacion) <= hasta &&
      (!areaId || peticion.area.id === areaId) &&
      (!filtros.tipoIncidenciaId || peticion.tipoIncidencia.id === filtros.tipoIncidenciaId) &&
      (!filtros.prioridadId || peticion.prioridad.id === filtros.prioridadId) &&
      (!filtros.responsableId || peticion.responsable?.id === filtros.responsableId),
  );
}

function fechaEnPeriodo(fecha: string | null | undefined, desde: Date, hasta: Date): boolean {
  if (!fecha) {
    return false;
  }
  const valor = new Date(fecha);
  return valor >= desde && valor <= hasta;
}

function promedio(valores: number[]): number {
  return valores.length === 0
    ? 0
    : valores.reduce((total, valor) => total + valor, 0) / valores.length;
}

function obtenerPeticionesEnPeriodo(
  datos: PeticionReportable[],
  filtros: FiltrosReportes,
): PeticionReportable[] {
  const { desde, hasta } = obtenerIntervalo(filtros);
  return datos.filter(({ peticion }) => fechaEnPeriodo(peticion.fechaCreacion, desde, hasta));
}

function obtenerPrimeraRespuestaHoras(
  registro: PeticionReportable,
  hasta: Date,
): number | undefined {
  const inicio = Date.parse(registro.peticion.fechaCreacion);
  const respuestaBitacora = registro.bitacora
    .filter(
      (movimiento) =>
        movimiento.usuario.nombreCompleto !== registro.peticion.solicitante.nombreCompleto &&
        [
          'ASIGNACION',
          'REASIGNACION',
          'REENVIO_AREA',
          'CAMBIO_PRIORIDAD',
          'CAMBIO_ESTADO',
        ].includes(movimiento.tipo),
    )
    .map((movimiento) => Date.parse(movimiento.fecha));
  const respuestaComentario = registro.comentarios
    .filter(
      (comentario) => comentario.autor.rol !== 'SUPERVISOR' && comentario.autor.rol !== 'AGENTE',
    )
    .map((comentario) => Date.parse(comentario.fecha));
  const primera = [...respuestaBitacora, ...respuestaComentario]
    .filter((fecha) => fecha >= inicio && fecha <= hasta.getTime())
    .sort((primero, segundo) => primero - segundo)[0];
  return primera === undefined ? undefined : (primera - inicio) / 3_600_000;
}

export async function obtenerResumen(filtros: FiltrosReportes): Promise<ResumenReporte> {
  const contexto = obtenerContextoAutorizado();
  const datos = aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId);
  const { desde, hasta } = obtenerIntervalo(filtros);
  const recibidas = obtenerPeticionesEnPeriodo(datos, filtros);
  const resueltas = datos.filter(({ detalle }) =>
    fechaEnPeriodo(detalle.fechaResolucion, desde, hasta),
  );
  const pendientes = datos.filter(
    ({ peticion, detalle }) =>
      new Date(peticion.fechaCreacion) <= hasta &&
      (!detalle.fechaResolucion || new Date(detalle.fechaResolucion) > hasta),
  );
  const vencidas = datos.filter(({ peticion, detalle }) => {
    const vencimiento = new Date(peticion.fechaVencimiento);
    return (
      vencimiento <= hasta &&
      (!detalle.fechaResolucion || new Date(detalle.fechaResolucion) > vencimiento)
    );
  });
  const primerasRespuestas = recibidas
    .map((registro) => obtenerPrimeraRespuestaHoras(registro, hasta))
    .filter((horas): horas is number => horas !== undefined);
  const tiemposResolucion = resueltas.map(
    ({ detalle, peticion }) =>
      (Date.parse(detalle.fechaResolucion ?? '') - Date.parse(peticion.fechaCreacion)) / 3_600_000,
  );
  const cumplimiento = resueltas.filter(
    ({ detalle, peticion }) =>
      Date.parse(detalle.fechaResolucion ?? '') - Date.parse(peticion.fechaCreacion) <=
      peticion.prioridad.tiempoObjetivoMinutos * 60_000,
  );
  const evaluaciones = datos
    .map(({ detalle }) => detalle.evaluacion)
    .filter((evaluacion) => evaluacion !== null && fechaEnPeriodo(evaluacion.fecha, desde, hasta));

  return {
    recibidas: recibidas.length,
    atendidas: resueltas.length,
    pendientes: pendientes.length,
    vencidas: vencidas.length,
    tiempoPrimeraRespuestaPromedioHoras: promedio(primerasRespuestas),
    tiempoResolucionPromedioHoras: promedio(tiemposResolucion),
    cumplimientoPorcentaje:
      resueltas.length === 0 ? 0 : (cumplimiento.length / resueltas.length) * 100,
    satisfaccionPromedio: promedio(evaluaciones.map((evaluacion) => evaluacion.calificacion)),
    totalEvaluaciones: evaluaciones.length,
  };
}

function fechaInicioAgrupacion(fecha: Date, agrupacion: AgrupacionReporte): Date {
  if (agrupacion === 'SEMANA') {
    return startOfWeek(fecha, { weekStartsOn: 1 });
  }
  if (agrupacion === 'MES') {
    return startOfMonth(fecha);
  }
  return startOfDay(fecha);
}

function avanzarAgrupacion(fecha: Date, agrupacion: AgrupacionReporte): Date {
  if (agrupacion === 'SEMANA') {
    return addWeeks(fecha, 1);
  }
  if (agrupacion === 'MES') {
    return addMonths(fecha, 1);
  }
  return addDays(fecha, 1);
}

export async function obtenerSerie(filtros: FiltrosReportes, agrupacion: AgrupacionReporte) {
  const contexto = obtenerContextoAutorizado();
  const datos = aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId);
  const { desde, hasta } = obtenerIntervalo(filtros);
  const conteos = new Map<
    string,
    { periodo: string; recibidas: number; atendidas: number; vencidas: number }
  >();
  for (
    let inicio = fechaInicioAgrupacion(desde, agrupacion);
    inicio <= hasta;
    inicio = avanzarAgrupacion(inicio, agrupacion)
  ) {
    const periodo = fechaAAaaaMmDd(inicio);
    conteos.set(periodo, { periodo, recibidas: 0, atendidas: 0, vencidas: 0 });
  }
  for (const { peticion, detalle } of datos) {
    const creacion = new Date(peticion.fechaCreacion);
    if (isWithinInterval(creacion, { start: desde, end: hasta })) {
      const periodo = fechaAAaaaMmDd(fechaInicioAgrupacion(creacion, agrupacion));
      const punto = conteos.get(periodo);
      if (punto) {
        punto.recibidas += 1;
      }
    }
    if (fechaEnPeriodo(detalle.fechaResolucion, desde, hasta)) {
      const fecha = new Date(detalle.fechaResolucion ?? '');
      const periodo = fechaAAaaaMmDd(fechaInicioAgrupacion(fecha, agrupacion));
      const punto = conteos.get(periodo);
      if (punto) {
        punto.atendidas += 1;
      }
    }
    const vencimiento = new Date(peticion.fechaVencimiento);
    if (
      isWithinInterval(vencimiento, { start: desde, end: hasta }) &&
      (!detalle.fechaResolucion || new Date(detalle.fechaResolucion) > vencimiento)
    ) {
      const periodo = fechaAAaaaMmDd(fechaInicioAgrupacion(vencimiento, agrupacion));
      const punto = conteos.get(periodo);
      if (punto) {
        punto.vencidas += 1;
      }
    }
  }
  return [...conteos.values()];
}

export async function obtenerFrecuentes(filtros: FiltrosReportes): Promise<FrecuentesReporte> {
  const contexto = obtenerContextoAutorizado();
  const datos = aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId);
  const recibidas = obtenerPeticionesEnPeriodo(datos, filtros);
  const areas = new Map<string, number>();
  const tipos = new Map<string, { nombre: string; areaNombre: string; total: number }>();
  for (const { peticion } of recibidas) {
    areas.set(peticion.area.nombre, (areas.get(peticion.area.nombre) ?? 0) + 1);
    const llave = `${peticion.area.id}:${peticion.tipoIncidencia.id}`;
    const tipo = tipos.get(llave) ?? {
      nombre: peticion.tipoIncidencia.nombre,
      areaNombre: peticion.area.nombre,
      total: 0,
    };
    tipo.total += 1;
    tipos.set(llave, tipo);
  }
  return {
    porArea: [...areas]
      .map(([nombre, total]) => ({ nombre, total }))
      .sort(
        (primero, segundo) =>
          segundo.total - primero.total || primero.nombre.localeCompare(segundo.nombre, 'es-MX'),
      )
      .slice(0, 10),
    porTipo: [...tipos.values()]
      .sort(
        (primero, segundo) =>
          segundo.total - primero.total || primero.nombre.localeCompare(segundo.nombre, 'es-MX'),
      )
      .slice(0, 10),
  };
}

export async function obtenerCargaResponsables(
  filtros: FiltrosReportes,
): Promise<CargaResponsableReporte[]> {
  const contexto = obtenerContextoAutorizado();
  const datos = aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId);
  const { desde, hasta } = obtenerIntervalo(filtros);
  const enPeriodo = datos.filter(
    ({ peticion, detalle }) =>
      fechaEnPeriodo(peticion.fechaCreacion, desde, hasta) ||
      fechaEnPeriodo(detalle.fechaResolucion, desde, hasta),
  );
  const grupos = new Map<string, PeticionReportable[]>();
  for (const registro of enPeriodo) {
    const responsable = registro.peticion.responsable;
    if (!responsable) {
      continue;
    }
    const grupo = grupos.get(String(responsable.id)) ?? [];
    grupo.push(registro);
    grupos.set(String(responsable.id), grupo);
  }
  return [...grupos.values()].map((registros) => {
    const primera = registros[0];
    const finalizadas = registros.filter(({ detalle }) =>
      fechaEnPeriodo(detalle.fechaResolucion, desde, hasta),
    );
    return {
      responsableNombre: primera.peticion.responsable?.nombreCompleto ?? 'Sin responsable',
      areaNombre: primera.peticion.area.nombre,
      asignadas: registros.length,
      enProceso: registros.filter(({ peticion }) => peticion.estado === 'EN_PROCESO').length,
      resueltas: finalizadas.length,
      vencidas: registros.filter(
        ({ peticion, detalle }) =>
          new Date(peticion.fechaVencimiento) <= hasta &&
          (!detalle.fechaResolucion ||
            new Date(detalle.fechaResolucion) > new Date(peticion.fechaVencimiento)),
      ).length,
      tiempoResolucionPromedioHoras: promedio(
        finalizadas.map(({ peticion, detalle }) =>
          differenceInHours(
            new Date(detalle.fechaResolucion ?? ''),
            new Date(peticion.fechaCreacion),
          ),
        ),
      ),
    };
  });
}

export async function obtenerSatisfaccion(filtros: FiltrosReportes): Promise<SatisfaccionReporte> {
  const contexto = obtenerContextoAutorizado();
  const datos = aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId);
  const { desde, hasta } = obtenerIntervalo(filtros);
  const evaluaciones = datos
    .map(({ peticion, detalle }) => ({ peticion, evaluacion: detalle.evaluacion }))
    .filter(
      (registro) =>
        registro.evaluacion !== null && fechaEnPeriodo(registro.evaluacion.fecha, desde, hasta),
    );
  const distribucion: SatisfaccionReporte['distribucion'] = {
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
  };
  for (const { evaluacion } of evaluaciones) {
    if (evaluacion) {
      const calificacion = String(evaluacion.calificacion) as keyof typeof distribucion;
      distribucion[calificacion] += 1;
    }
  }
  return {
    distribucion,
    promedio: promedio(evaluaciones.map((registro) => registro.evaluacion?.calificacion ?? 0)),
    comentariosRecientes: evaluaciones
      .filter(
        (
          registro,
        ): registro is typeof registro & {
          evaluacion: NonNullable<typeof registro.evaluacion>;
        } => Boolean(registro.evaluacion?.comentario),
      )
      .sort(
        (primero, segundo) =>
          Date.parse(segundo.evaluacion.fecha) - Date.parse(primero.evaluacion.fecha),
      )
      .slice(0, 10)
      .map(({ peticion, evaluacion }) => ({
        folio: peticion.folio,
        calificacion: evaluacion.calificacion,
        comentario: evaluacion.comentario ?? '',
        fecha: evaluacion.fecha,
      })),
  };
}

async function obtenerFilasExportacion(
  filtros: FiltrosReportes,
  seccion: SeccionReporte,
): Promise<unknown[][]> {
  if (seccion === 'RESUMEN') {
    const resumen = await obtenerResumen(filtros);
    return [
      ['Indicador', 'Valor'],
      ['Recibidas', resumen.recibidas],
      ['Atendidas', resumen.atendidas],
      ['Pendientes', resumen.pendientes],
      ['Vencidas', resumen.vencidas],
      ['Primera respuesta promedio (horas)', resumen.tiempoPrimeraRespuestaPromedioHoras],
      ['Resolución promedio (horas)', resumen.tiempoResolucionPromedioHoras],
      ['Cumplimiento (%)', resumen.cumplimientoPorcentaje],
      ['Satisfacción promedio', resumen.satisfaccionPromedio],
      ['Total de evaluaciones', resumen.totalEvaluaciones],
    ];
  }
  if (seccion === 'CARGA') {
    const carga = await obtenerCargaResponsables(filtros);
    return [
      [
        'Responsable',
        'Área',
        'Asignadas',
        'En proceso',
        'Resueltas',
        'Vencidas',
        'Resolución promedio (horas)',
      ],
      ...carga.map((registro) => [
        registro.responsableNombre,
        registro.areaNombre,
        registro.asignadas,
        registro.enProceso,
        registro.resueltas,
        registro.vencidas,
        registro.tiempoResolucionPromedioHoras,
      ]),
    ];
  }
  if (seccion === 'SATISFACCION') {
    const satisfaccion = await obtenerSatisfaccion(filtros);
    return [
      ['Calificación', 'Cantidad'],
      ...Object.entries(satisfaccion.distribucion),
      [],
      ['Folio', 'Calificación', 'Comentario', 'Fecha'],
      ...satisfaccion.comentariosRecientes.map((registro) => [
        registro.folio,
        registro.calificacion,
        registro.comentario,
        registro.fecha,
      ]),
    ];
  }
  const contexto = obtenerContextoAutorizado();
  const datos = obtenerPeticionesEnPeriodo(
    aplicarFiltros((await obtenerDatosBase()).peticiones, filtros, contexto.areaId),
    filtros,
  );
  return [
    [
      'Folio',
      'Asunto',
      'Área',
      'Tipo',
      'Prioridad',
      'Estado',
      'Solicitante',
      'Responsable',
      'Creación',
      'Vencimiento',
      'Resolución',
    ],
    ...datos.map(({ peticion, detalle }) => [
      peticion.folio,
      peticion.asunto,
      peticion.area.nombre,
      peticion.tipoIncidencia.nombre,
      peticion.prioridad.nombre,
      peticion.estado,
      peticion.solicitante.nombreCompleto,
      peticion.responsable?.nombreCompleto ?? '',
      peticion.fechaCreacion,
      peticion.fechaVencimiento,
      detalle.fechaResolucion ?? '',
    ]),
  ];
}

export async function exportar(
  filtros: FiltrosReportes,
  formato: FormatoReporte,
  seccion: SeccionReporte,
): Promise<ResultadoExportacionReporte> {
  const filas = await obtenerFilasExportacion(filtros, seccion);
  const csv = crearCsv(filas);
  const simuladoXlsx = formato === 'XLSX';
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (usuario) {
    const actividad = await import('@/servicios/simulacion/actividadSimulada');
    actividad.registrarActividad({
      usuarioId: usuario.id,
      accion: 'REPORTE_EXPORTADO',
      detalle: `Exportó la sección ${seccion} en formato ${formato}${simuladoXlsx ? ' (archivo CSV simulado)' : ''}.`,
      entidad: 'reporte',
      entidadId: seccion,
    });
  }
  return {
    blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    nombreArchivo: `reporte-${seccion.toLocaleLowerCase('es-MX')}-${filtros.desde}-${filtros.hasta}.csv`,
    ...(simuladoXlsx
      ? {
          aviso:
            'La exportación Excel no está disponible en simulación. Se descargó un CSV en su lugar.',
        }
      : {}),
  };
}
