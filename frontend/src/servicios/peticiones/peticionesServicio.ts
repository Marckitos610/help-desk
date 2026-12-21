// Servicios autenticados para listas, detalle y acciones de las peticiones.
import { z } from 'zod';
import { ENDPOINTS } from '@/configuracion/endpoints';
import { entorno } from '@/configuracion/entorno';
import {
  comentarioApiEsquema,
  movimientoBitacoraApiEsquema,
  peticionDetalleApiEsquema,
  peticionResumenApiEsquema,
} from '@/esquemas/peticionEsquema';
import { usuarioAdminApiEsquema } from '@/esquemas/usuarioAdminEsquema';
import { aaaaMmDdAFecha } from '@/utilidades/fechas';
import { esRolAdministrador } from '@/utilidades/roles';
import { obtenerTokenAcceso, obtenerUsuarioActual } from '@/servicios/almacenTokens';
import { clienteHttp } from '@/servicios/clienteHttp';
import type {
  ComentarioPeticion,
  ConteoEstadosBandeja,
  EstadoPeticion,
  FiltrosBandeja,
  FiltrosConteoEstadosBandeja,
  FiltrosMisPeticiones,
  MovimientoBitacora,
  PeticionDetalle,
  PeticionResumen,
  ResponsablePeticion,
  RespuestaMisPeticiones,
  RespuestaPeticiones,
  SolicitudCambiarEstadoPeticion,
  SolicitudCrearPeticion,
  SolicitudEvaluarPeticion,
  SolicitudReasignarPeticion,
  SolicitudReenviarPeticion,
} from '@/tipos/peticiones';

const respuestaPaginadaEsquema = z.object({
  content: z.array(peticionResumenApiEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});

const ESTADOS_BACKEND: readonly EstadoPeticion[] = [
  'ABIERTA',
  'EN_PROCESO',
  'EN_ESPERA',
  'RESUELTA',
  'CERRADA',
];

const ESTADOS_POR_GRUPO: Record<
  'EN_CURSO' | 'RESUELTAS' | 'CERRADAS',
  readonly EstadoPeticion[]
> = {
  EN_CURSO: entorno.usarSimulacion
    ? ['ABIERTA', 'EN_REVISION', 'EN_PROCESO', 'EN_ESPERA']
    : ['ABIERTA', 'EN_PROCESO', 'EN_ESPERA'],
  RESUELTAS: ['RESUELTA'],
  CERRADAS: ['CERRADA'],
};

const ORDEN_A_SORT: Record<NonNullable<FiltrosBandeja['orden']>, string> = {
  VENCIMIENTO_ASC: 'fechaLimiteSla,asc',
  CREACION_DESC: 'createdAt,desc',
  PRIORIDAD_DESC: 'prioridad.nivelOrden,asc',
};

const folioAIdCache = new Map<string, number>();

function cachearPeticion<T extends { id: number; folio: string }>(peticion: T): T {
  folioAIdCache.set(peticion.folio.toUpperCase(), peticion.id);
  return peticion;
}

function cachearPagina(respuesta: RespuestaPeticiones): RespuestaPeticiones {
  for (const peticion of respuesta.content) {
    cachearPeticion(peticion);
  }
  return respuesta;
}

async function resolverTicketId(folioOId: string): Promise<number> {
  const limpio = folioOId.trim();
  if (/^\d+$/.test(limpio)) {
    return Number(limpio);
  }
  const cacheado = folioAIdCache.get(limpio.toUpperCase());
  if (cacheado !== undefined) {
    return cacheado;
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
    params: { search: limpio, page: 0, size: 20 },
  });
  const pagina = cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
  const coincidencia = pagina.content.find(
    (item) => item.folio.toUpperCase() === limpio.toUpperCase(),
  );
  if (coincidencia) {
    return coincidencia.id;
  }
  throw {
    status: 404,
    title: 'No encontrado',
    detail: 'No encontramos esa petición.',
  };
}

function estaVencida(peticion: PeticionResumen): boolean {
  if (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') {
    return false;
  }
  return Date.parse(peticion.fechaVencimiento) < Date.now();
}

function estaPorVencer(peticion: PeticionResumen): boolean {
  if (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') {
    return false;
  }
  const restanteMs = Date.parse(peticion.fechaVencimiento) - Date.now();
  return restanteMs >= 0 && restanteMs <= 4 * 60 * 60 * 1000;
}

function filtrarBandejaLocal(
  lista: PeticionResumen[],
  filtros: Omit<FiltrosBandeja, 'page' | 'size'>,
): PeticionResumen[] {
  const desde = aaaaMmDdAFecha(filtros.desde);
  const hasta = aaaaMmDdAFecha(filtros.hasta);
  if (desde) desde.setHours(0, 0, 0, 0);
  if (hasta) hasta.setHours(23, 59, 59, 999);

  return lista.filter((item) => {
    if (filtros.tipoIncidenciaId && item.tipoIncidencia.id !== filtros.tipoIncidenciaId) {
      return false;
    }
    if (filtros.responsable === 'SIN_ASIGNAR' && item.responsable !== null) {
      return false;
    }
    if (typeof filtros.responsable === 'number' && item.responsable?.id !== filtros.responsable) {
      return false;
    }
    if (filtros.soloVencidas && !estaVencida(item)) {
      return false;
    }
    if (filtros.soloAlertasVencimiento && !estaVencida(item) && !estaPorVencer(item)) {
      return false;
    }
    const creado = Date.parse(item.fechaCreacion);
    if (desde && creado < desde.getTime()) {
      return false;
    }
    if (hasta && creado > hasta.getTime()) {
      return false;
    }
    return true;
  });
}

function requiereFiltroLocalBandeja(filtros: Omit<FiltrosBandeja, 'page' | 'size'>): boolean {
  return Boolean(
    filtros.tipoIncidenciaId ||
      filtros.responsable === 'SIN_ASIGNAR' ||
      typeof filtros.responsable === 'number' ||
      filtros.soloVencidas ||
      filtros.soloAlertasVencimiento ||
      filtros.desde ||
      filtros.hasta,
  );
}

interface OpcionesCrearComentario {
  claveIdempotencia: string;
  alProgresar?: (porcentaje: number) => void;
}

interface OpcionesCrearPeticion {
  claveIdempotencia: string;
  alProgresar?: (porcentaje: number) => void;
}

export async function listarBandeja(filtros: FiltrosBandeja): Promise<RespuestaPeticiones> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return simulacion.listarBandejaComoUsuarioSimulado(filtros, obtenerTokenAcceso());
  }

  const sort = ORDEN_A_SORT[filtros.orden ?? 'VENCIMIENTO_ASC'];
  const paramsBase = {
    ...(filtros.responsable === 'MIOS' ? { scope: 'mios' } : {}),
    ...(filtros.estado && filtros.estado !== 'EN_REVISION' ? { estado: filtros.estado } : {}),
    ...(filtros.areaId ? { areaId: filtros.areaId } : {}),
    ...(filtros.prioridadId ? { prioridadId: filtros.prioridadId } : {}),
    ...(filtros.search ? { search: filtros.search } : {}),
    sort,
  };

  if (!requiereFiltroLocalBandeja(filtros)) {
    const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
      params: {
        ...paramsBase,
        page: filtros.page,
        size: filtros.size,
      },
    });
    return cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
    params: { ...paramsBase, page: 0, size: 100 },
  });
  const pagina = cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
  const filtrados = filtrarBandejaLocal(pagina.content, filtros);
  const totalElements = filtrados.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;
  return {
    content: filtrados.slice(inicio, inicio + filtros.size),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: totalPages === 0 || filtros.page >= totalPages - 1,
  };
}

export async function obtenerConteoEstadosBandeja(
  filtros: FiltrosConteoEstadosBandeja,
): Promise<ConteoEstadosBandeja> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return simulacion.obtenerConteoEstadosBandejaComoUsuarioSimulado(
      filtros,
      obtenerTokenAcceso(),
    );
  }

  const paramsBase = {
    ...(filtros.responsable === 'MIOS' ? { scope: 'mios' } : {}),
    ...(filtros.areaId ? { areaId: filtros.areaId } : {}),
    ...(filtros.prioridadId ? { prioridadId: filtros.prioridadId } : {}),
    ...(filtros.search ? { search: filtros.search } : {}),
  };

  if (requiereFiltroLocalBandeja(filtros)) {
    const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
      params: { ...paramsBase, page: 0, size: 100 },
    });
    const pagina = cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
    const filtrados = filtrarBandejaLocal(pagina.content, filtros);
    const conteo: ConteoEstadosBandeja = {};
    for (const item of filtrados) {
      conteo[item.estado] = (conteo[item.estado] ?? 0) + 1;
    }
    return conteo;
  }

  const conteos = await Promise.all(
    ESTADOS_BACKEND.map(async (estado) => {
      const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
        params: { ...paramsBase, estado, page: 0, size: 1 },
      });
      const parsed = respuestaPaginadaEsquema.parse(respuesta.data);
      return [estado, parsed.totalElements] as const;
    }),
  );

  return Object.fromEntries(conteos) as ConteoEstadosBandeja;
}

export async function listarPersonalArea(areaId: number): Promise<ResponsablePeticion[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return simulacion.listarPersonalAreaComoUsuarioSimulado(areaId, obtenerTokenAcceso());
  }

  const actual = obtenerUsuarioActual();
  if (actual && esRolAdministrador(actual.rol.nombre)) {
    try {
      const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.administracion.usuarios);
      if (Array.isArray(respuesta.data)) {
        const usuarios = z.array(usuarioAdminApiEsquema).parse(respuesta.data);
        return usuarios
          .filter(
            (u) =>
              u.activo &&
              (esRolAdministrador(u.rol.nombre) ||
                (u.rol.esAreaOperativa && u.area?.id === areaId)),
          )
          .map((u) => ({
            id: u.id,
            nombreCompleto: u.nombreCompleto,
            cargaActiva: 0,
          }));
      }
    } catch {
      // Fallback abajo si la consulta administrativa no está disponible.
    }
  }

  if (actual && (esRolAdministrador(actual.rol.nombre) || (actual.rol.esAreaOperativa && actual.area?.id === areaId))) {
    return [{ id: actual.id, nombreCompleto: actual.nombreCompleto, cargaActiva: 0 }];
  }

  return [];
}

export async function asignarResponsable(
  folio: string,
  responsableId: number,
  claveIdempotencia: string,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.asignarResponsableComoUsuarioSimulado(
      folio,
      responsableId,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(folio);
  await clienteHttp.patch(
    ENDPOINTS.tickets.asignar(ticketId),
    { asignadoAId: responsableId },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

export async function reasignarResponsable(
  solicitud: SolicitudReasignarPeticion,
  claveIdempotencia: string,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.reasignarResponsableComoUsuarioSimulado(
      solicitud,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(solicitud.folio);
  await clienteHttp.patch(
    ENDPOINTS.tickets.asignar(ticketId),
    { asignadoAId: solicitud.responsableId },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

export async function reenviarPeticion(
  solicitud: SolicitudReenviarPeticion,
  claveIdempotencia: string,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.reenviarPeticionComoUsuarioSimulado(
      solicitud,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(solicitud.folio);
  await clienteHttp.patch(
    ENDPOINTS.tickets.reenviar(ticketId),
    {
      nuevaAreaId: solicitud.areaId,
      nuevoTipoIncidenciaId: solicitud.tipoIncidenciaId,
      motivo: solicitud.motivo,
    },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

export async function cambiarEstadoOperativo(
  solicitud: SolicitudCambiarEstadoPeticion,
  claveIdempotencia: string,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.cambiarEstadoOperativoComoUsuarioSimulado(
      solicitud,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(solicitud.folio);
  const comentario = solicitud.notaResolucion || solicitud.motivo;
  await clienteHttp.patch(
    ENDPOINTS.tickets.estado(ticketId),
    {
      nuevoEstado: solicitud.estado,
      ...(comentario ? { comentario } : {}),
    },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

function aplicarFiltrosLocalesMias(
  lista: PeticionResumen[],
  filtros: FiltrosMisPeticiones,
): PeticionResumen[] {
  const actual = obtenerUsuarioActual();
  const restringirASolicitante = Boolean(
    actual && (actual.rol.alcanceGlobal || actual.rol.esAreaOperativa),
  );
  const desdeMs = filtros.desde ? Date.parse(filtros.desde) : null;
  const hastaMs = filtros.hasta ? Date.parse(filtros.hasta) : null;

  return lista.filter((item) => {
    if (restringirASolicitante && actual && item.solicitante.id !== actual.id) {
      return false;
    }
    if (filtros.grupoEstado && filtros.grupoEstado !== 'TODAS' && !filtros.estado) {
      const permitidos = ESTADOS_POR_GRUPO[filtros.grupoEstado];
      if (!permitidos.includes(item.estado)) {
        return false;
      }
    }
    if (filtros.soloVencidas && !estaVencida(item)) {
      return false;
    }
    if (filtros.soloPorEvaluar && item.estado !== 'RESUELTA') {
      return false;
    }
    const creado = Date.parse(item.fechaCreacion);
    if (desdeMs !== null && creado < desdeMs) {
      return false;
    }
    if (hastaMs !== null && creado > hastaMs) {
      return false;
    }
    return true;
  });
}

export async function crear(
  datos: SolicitudCrearPeticion,
  archivos: File[],
  opciones: OpcionesCrearPeticion,
): Promise<PeticionResumen> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return peticionResumenApiEsquema.parse(
      await simulacion.crearComoUsuarioSimulado(
        datos,
        archivos,
        opciones.claveIdempotencia,
        obtenerTokenAcceso(),
        opciones.alProgresar,
      ),
    );
  }

  const formulario = new FormData();
  formulario.append('data', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
  for (const archivo of archivos) {
    formulario.append('archivos', archivo, archivo.name);
  }

  const respuesta = await clienteHttp.post<unknown>(ENDPOINTS.tickets.lista, formulario, {
    headers: { 'Idempotency-Key': opciones.claveIdempotencia },
    onUploadProgress: (evento) => {
      if (evento.total && evento.total > 0) {
        opciones.alProgresar?.(Math.min(100, Math.round((evento.loaded / evento.total) * 100)));
      }
    },
  });
  opciones.alProgresar?.(100);
  return cachearPeticion(peticionResumenApiEsquema.parse(respuesta.data));
}

export async function listarMias(filtros: FiltrosMisPeticiones): Promise<RespuestaMisPeticiones> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return simulacion.listarMiasComoUsuarioSimulado(filtros, obtenerTokenAcceso());
  }

  const actual = obtenerUsuarioActual();
  const necesitaFiltradoLocal = Boolean(
    (actual && (actual.rol.alcanceGlobal || actual.rol.esAreaOperativa)) ||
      (filtros.grupoEstado && filtros.grupoEstado !== 'TODAS' && !filtros.estado) ||
      filtros.soloVencidas ||
      filtros.soloPorEvaluar ||
      filtros.desde ||
      filtros.hasta,
  );

  const paramsBase = {
    ...(filtros.search ? { search: filtros.search } : {}),
    ...(filtros.estado && filtros.estado !== 'EN_REVISION' ? { estado: filtros.estado } : {}),
    ...(filtros.areaId ? { areaId: filtros.areaId } : {}),
    ...(filtros.prioridadId ? { prioridadId: filtros.prioridadId } : {}),
    sort: 'createdAt,desc',
  };

  if (!necesitaFiltradoLocal) {
    const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
      params: { ...paramsBase, page: filtros.page, size: filtros.size },
    });
    return cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
  }

  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.lista, {
    params: { ...paramsBase, page: 0, size: 100 },
  });
  const pagina = cachearPagina(respuestaPaginadaEsquema.parse(respuesta.data));
  const filtrados = aplicarFiltrosLocalesMias(pagina.content, filtros);
  const totalElements = filtrados.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;

  return {
    content: filtrados.slice(inicio, inicio + filtros.size),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: totalPages === 0 || filtros.page >= totalPages - 1,
  };
}

export async function obtenerDetalle(folio: string): Promise<PeticionDetalle> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return peticionDetalleApiEsquema.parse(
      await simulacion.obtenerDetalleComoUsuarioSimulado(folio, obtenerTokenAcceso()),
    );
  }
  const ticketId = await resolverTicketId(folio);
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.detalle(ticketId));
  return cachearPeticion(peticionDetalleApiEsquema.parse(respuesta.data));
}

export async function listarComentarios(folio: string): Promise<ComentarioPeticion[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return z
      .array(comentarioApiEsquema)
      .parse(await simulacion.listarComentariosComoUsuarioSimulado(folio, obtenerTokenAcceso()));
  }
  const ticketId = await resolverTicketId(folio);
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.comentarios(ticketId));
  return z.array(comentarioApiEsquema).parse(respuesta.data);
}

export async function crearComentario(
  folio: string,
  texto: string,
  archivos: File[],
  opciones: OpcionesCrearComentario,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.crearComentarioComoUsuarioSimulado(
      folio,
      texto,
      archivos,
      opciones.claveIdempotencia,
      obtenerTokenAcceso(),
      opciones.alProgresar,
    );
    return;
  }

  const ticketId = await resolverTicketId(folio);
  const datos = new FormData();
  datos.append(
    'data',
    new Blob([JSON.stringify({ contenido: texto, esNotaInterna: false })], {
      type: 'application/json',
    }),
  );
  for (const archivo of archivos) {
    datos.append('archivos', archivo, archivo.name);
  }
  await clienteHttp.post(ENDPOINTS.tickets.comentarios(ticketId), datos, {
    headers: { 'Idempotency-Key': opciones.claveIdempotencia },
    onUploadProgress: (evento) => {
      if (evento.total && evento.total > 0) {
        opciones.alProgresar?.(Math.min(100, Math.round((evento.loaded / evento.total) * 100)));
      }
    },
  });
  opciones.alProgresar?.(100);
}

export async function listarBitacora(folio: string): Promise<MovimientoBitacora[]> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return z
      .array(movimientoBitacoraApiEsquema)
      .parse(await simulacion.listarBitacoraComoUsuarioSimulado(folio, obtenerTokenAcceso()));
  }
  const ticketId = await resolverTicketId(folio);
  const respuesta = await clienteHttp.get<unknown>(ENDPOINTS.tickets.historial(ticketId));
  return z.array(movimientoBitacoraApiEsquema).parse(respuesta.data);
}

export async function descargarAdjunto(folio: string, id: number): Promise<Blob> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    return simulacion.descargarAdjuntoComoUsuarioSimulado(folio, id, obtenerTokenAcceso());
  }
  const ticketId = await resolverTicketId(folio);
  const respuesta = await clienteHttp.get<Blob>(
    `${ENDPOINTS.tickets.detalle(ticketId)}/adjuntos/${id}`,
    { responseType: 'blob' },
  );
  return respuesta.data;
}

export async function confirmar(folio: string, claveIdempotencia: string): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.confirmarComoUsuarioSimulado(folio, claveIdempotencia, obtenerTokenAcceso());
    return;
  }
  const ticketId = await resolverTicketId(folio);
  await clienteHttp.patch<void>(
    ENDPOINTS.tickets.estado(ticketId),
    { nuevoEstado: 'CERRADA', comentario: 'Solución confirmada por el solicitante.' },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

export async function reabrir(
  folio: string,
  motivo: string,
  claveIdempotencia: string,
): Promise<void> {
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.reabrirComoUsuarioSimulado(
      folio,
      motivo,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(folio);
  await clienteHttp.patch<void>(
    ENDPOINTS.tickets.estado(ticketId),
    { nuevoEstado: 'ABIERTA', comentario: motivo },
    { headers: { 'Idempotency-Key': claveIdempotencia } },
  );
}

export async function evaluar(
  folio: string,
  solicitud: SolicitudEvaluarPeticion,
  claveIdempotencia: string,
): Promise<void> {
  const datos = {
    calificacion: solicitud.calificacion,
    ...(solicitud.comentario ? { comentario: solicitud.comentario } : {}),
  };
  if (import.meta.env.DEV && entorno.usarSimulacion) {
    const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
    await simulacion.evaluarComoUsuarioSimulado(
      folio,
      datos,
      claveIdempotencia,
      obtenerTokenAcceso(),
    );
    return;
  }
  const ticketId = await resolverTicketId(folio);
  await clienteHttp.post<void>(ENDPOINTS.tickets.evaluacion(ticketId), datos, {
    headers: { 'Idempotency-Key': claveIdempotencia },
  });
}
