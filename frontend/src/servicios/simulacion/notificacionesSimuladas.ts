// Almacén en memoria de notificaciones para las sesiones simuladas de desarrollo.
import {
  obtenerUsuarioAutenticadoSimulado,
  obtenerUsuariosAutenticacionSimulados,
} from '@/servicios/simulacion/autenticacionSimulada';
import { obtenerFoliosSimuladosParaUsuario } from '@/servicios/simulacion/peticionesSimuladas';
import type { DetalleProblema } from '@/tipos/api';
import type { FiltrosNotificaciones, Notificacion, TipoNotificacion } from '@/tipos/notificaciones';

const LATENCIA_SIMULADA_MS = 300;
const TIPOS_NOTIFICACION: TipoNotificacion[] = [
  'PETICION_REGISTRADA',
  'CAMBIO_ESTADO',
  'NUEVO_COMENTARIO',
  'ASIGNACION',
  'REENVIO_AREA',
  'PETICION_RESUELTA',
  'PROXIMA_A_VENCER',
  'VENCIDA',
];
const TIPOS_SEMILLA = TIPOS_NOTIFICACION.filter(
  (tipo) => tipo !== 'PROXIMA_A_VENCER' && tipo !== 'VENCIDA',
);

const PLANTILLAS: Record<TipoNotificacion, { titulo: string; mensaje: string }> = {
  PETICION_REGISTRADA: {
    titulo: 'Petición registrada',
    mensaje: 'Tu petición fue registrada y está lista para su seguimiento.',
  },
  CAMBIO_ESTADO: {
    titulo: 'Cambió el estado de una petición',
    mensaje: 'Se actualizó el estado de la petición.',
  },
  NUEVO_COMENTARIO: {
    titulo: 'Nuevo comentario',
    mensaje: 'Hay un comentario nuevo en una petición.',
  },
  ASIGNACION: {
    titulo: 'Petición asignada',
    mensaje: 'Una petición fue asignada para su atención.',
  },
  REENVIO_AREA: {
    titulo: 'Petición reenviada',
    mensaje: 'Una petición fue reenviada a otra área.',
  },
  PETICION_RESUELTA: {
    titulo: 'Petición resuelta',
    mensaje: 'El área indicó que la petición está resuelta.',
  },
  PROXIMA_A_VENCER: {
    titulo: 'Petición próxima a vencer',
    mensaje: 'Una petición está próxima a llegar a su fecha objetivo.',
  },
  VENCIDA: {
    titulo: 'Petición vencida',
    mensaje: 'Una petición superó su fecha objetivo.',
  },
};

const notificacionesPorUsuario = new Map<number, Notificacion[]>();
let secuenciaNotificacion = 0;

function esperar(): Promise<void> {
  return new Promise((resolver) => window.setTimeout(resolver, LATENCIA_SIMULADA_MS));
}

function crearError(status: number, detail: string, instance: string): Error & DetalleProblema {
  return Object.assign(new Error(detail), {
    type: 'about:blank',
    title: status === 401 ? 'No autorizado' : 'Recurso no encontrado',
    status,
    detail,
    instance,
    timestamp: new Date().toISOString(),
  });
}

function obtenerIdUsuario(tokenAcceso: string | null): number {
  const usuario = obtenerUsuarioAutenticadoSimulado(tokenAcceso);
  if (!usuario) {
    throw crearError(401, 'La sesión simulada no está disponible.', '/notificaciones');
  }
  return usuario.id;
}

function crearNotificacion(
  tipo: TipoNotificacion,
  folio: string | null,
  fecha: string,
  leida: boolean,
  contenido?: { titulo: string; mensaje: string },
): Notificacion {
  const plantilla = contenido ?? PLANTILLAS[tipo];
  return {
    id: ++secuenciaNotificacion,
    tipo,
    titulo: plantilla.titulo,
    mensaje: plantilla.mensaje,
    folio,
    fecha,
    leida,
  };
}

function obtenerAlmacen(usuarioId: number): Notificacion[] {
  let notificaciones = notificacionesPorUsuario.get(usuarioId);
  if (!notificaciones) {
    notificaciones = [];
    notificacionesPorUsuario.set(usuarioId, notificaciones);
  }
  return notificaciones;
}

async function sincronizarAlertasVencimiento(usuarioId: number): Promise<void> {
  // Pendiente de confirmar con backend: un proceso programado del servidor genera las alertas.
  const simulacion = await import('@/servicios/simulacion/peticionesSimuladas');
  const almacen = obtenerAlmacen(usuarioId);
  for (const alerta of simulacion.obtenerAlertasVencimientoParaUsuarioSimulado(usuarioId)) {
    const duplicada = almacen.some(
      (notificacion) => notificacion.tipo === alerta.tipo && notificacion.folio === alerta.folio,
    );
    if (!duplicada) {
      almacen.unshift(
        crearNotificacion(alerta.tipo, alerta.folio, new Date().toISOString(), false),
      );
    }
  }
}

function crearSemillas(usuarioId: number): Notificacion[] {
  const folios = obtenerFoliosSimuladosParaUsuario(usuarioId);
  if (folios.length === 0) {
    throw new Error(`No hay peticiones simuladas para el usuario ${usuarioId}.`);
  }

  const ahora = Date.now();
  return Array.from({ length: 12 }, (_, indice) => {
    const tipo = TIPOS_SEMILLA[indice % TIPOS_SEMILLA.length];
    return crearNotificacion(
      tipo,
      folios[indice % folios.length],
      new Date(ahora - indice * 12 * 60 * 60 * 1000).toISOString(),
      indice >= 4,
    );
  });
}

for (const usuario of obtenerUsuariosAutenticacionSimulados()) {
  notificacionesPorUsuario.set(usuario.id, crearSemillas(usuario.id));
}

export async function listar(
  filtros: FiltrosNotificaciones,
  tokenAcceso: string | null,
): Promise<{
  content: Notificacion[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}> {
  await esperar();
  const usuarioId = obtenerIdUsuario(tokenAcceso);
  await sincronizarAlertasVencimiento(usuarioId);
  const filtradas = obtenerAlmacen(usuarioId)
    .filter((notificacion) => !filtros.soloNoLeidas || !notificacion.leida)
    .filter((notificacion) => !filtros.tipo || notificacion.tipo === filtros.tipo)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
  const totalElements = filtradas.length;
  const totalPages = Math.ceil(totalElements / filtros.size);
  const inicio = filtros.page * filtros.size;

  return {
    content: filtradas
      .slice(inicio, inicio + filtros.size)
      .map((notificacion) => ({ ...notificacion })),
    page: filtros.page,
    size: filtros.size,
    totalElements,
    totalPages,
    last: filtros.page >= totalPages - 1,
  };
}

export async function obtenerConteo(tokenAcceso: string | null): Promise<{ total: number }> {
  await esperar();
  const usuarioId = obtenerIdUsuario(tokenAcceso);
  await sincronizarAlertasVencimiento(usuarioId);
  return { total: obtenerAlmacen(usuarioId).filter((notificacion) => !notificacion.leida).length };
}

export async function marcarLeida(id: number, tokenAcceso: string | null): Promise<void> {
  await esperar();
  const usuarioId = obtenerIdUsuario(tokenAcceso);
  const notificacion = obtenerAlmacen(usuarioId).find((elemento) => elemento.id === id);
  if (!notificacion) {
    throw crearError(404, 'No se encontró la notificación.', `/notificaciones/${id}/leida`);
  }
  notificacion.leida = true;
}

export async function marcarTodasLeidas(tokenAcceso: string | null): Promise<void> {
  await esperar();
  const usuarioId = obtenerIdUsuario(tokenAcceso);
  for (const notificacion of obtenerAlmacen(usuarioId)) {
    notificacion.leida = true;
  }
}

export function agregarNotificacionSimulada(
  usuarioId: number,
  datos: Pick<Notificacion, 'tipo' | 'titulo' | 'mensaje' | 'folio'>,
): void {
  obtenerAlmacen(usuarioId).unshift(
    crearNotificacion(datos.tipo, datos.folio, new Date().toISOString(), false, {
      titulo: datos.titulo,
      mensaje: datos.mensaje,
    }),
  );
}

export function agregarNotificacionAleatoria(usuarioId: number): void {
  const folios = obtenerFoliosSimuladosParaUsuario(usuarioId);
  if (folios.length === 0) {
    return;
  }
  const tipo = TIPOS_NOTIFICACION[Math.floor(Math.random() * TIPOS_NOTIFICACION.length)];
  const folio = folios[Math.floor(Math.random() * folios.length)];
  const plantilla = PLANTILLAS[tipo];
  agregarNotificacionSimulada(usuarioId, {
    tipo,
    titulo: plantilla.titulo,
    mensaje: plantilla.mensaje,
    folio,
  });
}
