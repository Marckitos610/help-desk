// Almacén compartido en memoria para peticiones ficticias y operaciones de desarrollo.
import {
  ESTADOS_PETICION,
  ESTADOS_SIGUIENTES_PETICION,
  ORDEN_ESTADOS_PETICION,
} from '@/configuracion/estadosPeticion';
import { MAX_ADJUNTOS } from '@/configuracion/adjuntos';
import {
  obtenerCatalogosSimulados,
  obtenerUsuariosAdministrativosSimulados,
} from '@/servicios/simulacion/administracionSimulada';
import {
  obtenerUsuarioAutenticadoSimulado,
  obtenerUsuariosAutenticacionSimulados,
} from '@/servicios/simulacion/autenticacionSimulada';
import { obtenerMotivoRechazoArchivo } from '@/utilidades/archivos';
import { aaaaMmDdAFecha } from '@/utilidades/fechas';
import { crearFolioCompatibilidad, extraerNumeroFolio } from '@/utilidades/folios';
import {
  calcularVencimientoLaboral,
  obtenerConfiguracionSimulada,
} from '@/servicios/simulacion/configuracionSimulada';
import type { DetalleProblema, RespuestaPaginada } from '@/tipos/api';
import type {
  AdjuntoMeta,
  ComentarioPeticion,
  EvaluacionPeticion,
  FiltrosBandeja,
  FiltrosConteoEstadosBandeja,
  FiltrosMisPeticiones,
  FiltrosPeticionesApi,
  MovimientoBitacora,
  PeticionDetalle,
  PeticionResumen,
  PermisosOperativosPeticion,
  ResponsablePeticion,
  SolicitudCambiarEstadoPeticion,
  SolicitudReasignarPeticion,
  SolicitudReenviarPeticion,
  SolicitudCrearPeticion,
  TipoMovimientoBitacora,
  EstadoPeticion,
} from '@/tipos/peticiones';
import type { AreaAdmin, PrioridadAdmin, TipoIncidenciaAdmin } from '@/tipos/catalogos';
import type { Usuario } from '@/tipos/autenticacion';

const LATENCIA_PETICION_MS = 600;
const TOTAL_SEMILLA = 40;
const idempotencias = new Map<string, PeticionResumen>();
const idempotenciasComentarios = new Map<string, ComentarioPeticion>();
const idempotenciasOperativas = new Map<string, PeticionResumen>();
const idempotenciasAccionesSolicitante = new Set<string>();
const detallesPorFolio = new Map<
  string,
  {
    descripcion: string;
    adjuntos: AdjuntoMeta[];
    evaluacion: EvaluacionPeticion | null;
    fechaResolucion: string | null;
    fechaCierre: string | null;
  }
>();
const comentariosPorFolio = new Map<string, ComentarioPeticion[]>();
const bitacoraPorFolio = new Map<string, MovimientoBitacora[]>();
const blobsAdjuntos = new Map<number, Blob>();
let secuenciaFolio = TOTAL_SEMILLA;
let secuenciaAdjunto = 0;
let secuenciaComentario = 0;
let secuenciaMovimiento = 0;
let peticiones: PeticionResumen[] = crearSemillaPeticiones();

export function obtenerPeticionesSimuladasParaBusqueda(): PeticionResumen[] {
  return peticiones.map(clonarPeticion);
}

function coincidePeticionFolio(peticion: PeticionResumen, folio: string): boolean {
  const numero = extraerNumeroFolio(folio);
  return peticion.folio === folio || (numero !== null && peticion.numero === numero);
}

type PersonaOperativaSimulada = Pick<
  Usuario,
  'id' | 'nombres' | 'apellidoPaterno' | 'apellidoMaterno' | 'nombreCompleto' | 'rol' | 'area'
> & {
  activo: boolean;
};

function obtenerPersonalOperativoSimulado(): PersonaOperativaSimulada[] {
  return obtenerUsuariosAutenticacionSimulados()
    .filter((persona) => persona.rol.esAreaOperativa && persona.area)
    .map((persona) => ({ ...persona, activo: true }));
}

interface OpcionesCrearPeticionSimulada {
  claveIdempotencia: string;
  solicitante: Usuario;
  alProgresar?: (porcentaje: number) => void;
}

function clonarPeticion(peticion: PeticionResumen): PeticionResumen {
  return {
    ...peticion,
    area: { ...peticion.area },
    tipoIncidencia: { ...peticion.tipoIncidencia },
    prioridad: { ...peticion.prioridad },
    solicitante: { ...peticion.solicitante },
    responsable: peticion.responsable ? { ...peticion.responsable } : null,
    permisosOperativos: {
      ...peticion.permisosOperativos,
      transicionesPermitidas: [...peticion.permisosOperativos.transicionesPermitidas],
    },
  };
}

function clonarAdjunto(adjunto: AdjuntoMeta): AdjuntoMeta {
  return { ...adjunto, autor: { ...adjunto.autor } };
}

function clonarComentario(comentario: ComentarioPeticion): ComentarioPeticion {
  return {
    ...comentario,
    autor: { ...comentario.autor },
    adjuntos: comentario.adjuntos.map(clonarAdjunto),
  };
}

function clonarMovimiento(movimiento: MovimientoBitacora): MovimientoBitacora {
  return { ...movimiento, usuario: { ...movimiento.usuario } };
}

function crearBlobSimulado(tipoMime: string, indice: number): Blob {
  if (tipoMime === 'image/png') {
    const imagenBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const bytes = Uint8Array.from(atob(imagenBase64), (caracter) => caracter.charCodeAt(0));
    return new Blob([bytes], { type: tipoMime });
  }
  return new Blob([`%PDF-1.4\n% Petición simulada ${indice}\n%%EOF`], { type: tipoMime });
}

function guardarAdjunto(
  nombre: string,
  tipoMime: string,
  autor: string,
  fechaCarga: string,
  blob: Blob,
): AdjuntoMeta {
  secuenciaAdjunto += 1;
  blobsAdjuntos.set(secuenciaAdjunto, blob);
  return {
    id: secuenciaAdjunto,
    nombre,
    tamanoBytes: blob.size,
    tipoMime,
    fechaCarga,
    autor: { nombreCompleto: autor },
  };
}

function crearMovimiento(
  fecha: string,
  tipo: TipoMovimientoBitacora,
  nombreUsuario: string,
  detalle: string,
): MovimientoBitacora {
  secuenciaMovimiento += 1;
  const usuario = obtenerUsuariosAutenticacionSimulados().find(
    (persona) => persona.nombreCompleto === nombreUsuario,
  );
  return {
    id: secuenciaMovimiento,
    fecha,
    usuario: {
      ...(usuario ? { id: usuario.id } : {}),
      ...(usuario ? { nombres: usuario.nombres } : {}),
      ...(usuario ? { apellidoPaterno: usuario.apellidoPaterno } : {}),
      ...(usuario ? { apellidoMaterno: usuario.apellidoMaterno } : {}),
      nombreCompleto: nombreUsuario,
    },
    tipo,
    detalle,
  };
}

function crearSemillaPeticiones(): PeticionResumen[] {
  const catalogos = obtenerCatalogosSimulados();
  const usuariosSolicitantes = obtenerUsuariosAutenticacionSimulados();
  const usuariosResponsables = obtenerPersonalOperativoSimulado();
  const areasActivas = catalogos.areas.filter((area) => area.activo);
  const prioridadesActivas = catalogos.prioridades.filter((prioridad) => prioridad.activo);
  const tiposActivos = catalogos.tiposIncidencia.filter((tipo) => tipo.activo);
  const ahora = Date.now();

  if (
    areasActivas.length === 0 ||
    prioridadesActivas.length === 0 ||
    tiposActivos.length === 0 ||
    usuariosSolicitantes.length === 0
  ) {
    throw new Error('No se pudieron cargar los datos simulados para sembrar peticiones.');
  }

  return Array.from({ length: TOTAL_SEMILLA }, (_, indice) => {
    const area = areasActivas[indice % areasActivas.length];
    const tiposArea = tiposActivos.filter((tipo) => tipo.areaId === area.id);
    if (tiposArea.length === 0) {
      throw new Error(`El área simulada ${area.nombre} no tiene tipos de incidencia activos.`);
    }

    const tipo = tiposArea[Math.floor(indice / areasActivas.length) % tiposArea.length];
    const prioridad = prioridadesActivas[indice % prioridadesActivas.length];
    const tiempoObjetivoMinutos =
      obtenerConfiguracionSimulada(area.id).tiemposObjetivoPorPrioridad?.[prioridad.id] ??
      prioridad.tiempoObjetivoMinutos;
    const solicitante = usuariosSolicitantes[indice % usuariosSolicitantes.length];
    let estado = ORDEN_ESTADOS_PETICION[indice % ORDEN_ESTADOS_PETICION.length];
    if (solicitante.id === 2 && (indice === 1 || indice === 9)) {
      estado = 'RESUELTA';
    } else if (solicitante.id === 2 && indice === 17) {
      estado = 'CERRADA';
    }
    const edadMinutos =
      indice % 7 === 0
        ? Math.round(tiempoObjetivoMinutos * 0.85)
        : indice % 5 === 1
          ? tiempoObjetivoMinutos + 120
          : (1 + ((indice * 7) % 29)) * 1440 + (indice % 12) * 60;
    const fechaCreacion = new Date(ahora - edadMinutos * 60_000);
    const fechaVencimiento = calcularVencimientoLaboral(
      fechaCreacion,
      tiempoObjetivoMinutos,
      area.id,
    );
    const fechaActualizacion = new Date(
      Math.min(ahora, fechaCreacion.getTime() + Math.min(edadMinutos * 0.4, 12 * 60) * 60_000),
    );
    const responsablesArea = usuariosResponsables.filter((usuario) => usuario.area?.id === area.id);
    const opcionesResponsable =
      responsablesArea.length > 0 ? responsablesArea : usuariosResponsables;
    const indiceEstado = ESTADOS_PETICION[estado].orden;
    const responsable =
      indiceEstado >= ESTADOS_PETICION.EN_PROCESO.orden && opcionesResponsable.length > 0
        ? opcionesResponsable[indice % opcionesResponsable.length]
        : null;
    const anio = fechaCreacion.getFullYear();

    return {
      id: indice + 1,
      numero: indice + 1,
      folio: crearFolioCompatibilidad(indice + 1, anio),
      asunto: `Solicitud de atención ${String(indice + 1).padStart(2, '0')}`,
      estado,
      area: { id: area.id, nombre: area.nombre },
      tipoIncidencia: { id: tipo.id, nombre: tipo.nombre },
      prioridad: {
        id: prioridad.id,
        nombre: prioridad.nombre,
        colorHex: prioridad.colorHex,
        tiempoObjetivoMinutos,
      },
      solicitante: {
        id: solicitante.id,
        nombres: solicitante.nombres,
        apellidoPaterno: solicitante.apellidoPaterno,
        apellidoMaterno: solicitante.apellidoMaterno,
        nombreCompleto: solicitante.nombreCompleto,
      },
      responsable: responsable
        ? {
            id: responsable.id,
            nombres: responsable.nombres,
            apellidoPaterno: responsable.apellidoPaterno,
            apellidoMaterno: responsable.apellidoMaterno,
            nombreCompleto: responsable.nombreCompleto,
          }
        : null,
      fechaCreacion: fechaCreacion.toISOString(),
      fechaVencimiento: fechaVencimiento.toISOString(),
      fechaActualizacion: fechaActualizacion.toISOString(),
      permisosOperativos: {
        puedeAsignar: false,
        puedeReasignar: false,
        puedeReenviar: false,
        transicionesPermitidas: [],
      },
    };
  });
}

function inicializarActividadSimulada(): void {
  const usuariosSolicitantes = obtenerUsuariosAutenticacionSimulados();
  const usuariosResponsables = obtenerPersonalOperativoSimulado();

  peticiones.forEach((peticion, indice) => {
    const solicitante = usuariosSolicitantes.find(
      (usuario) => usuario.id === peticion.solicitante.id,
    );
    const responsable = usuariosResponsables.find(
      (usuario) => usuario.id === peticion.responsable?.id,
    );
    if (!solicitante) {
      throw new Error(`No se encontró el solicitante simulado de ${peticion.folio}.`);
    }

    const adjuntos: AdjuntoMeta[] = [];
    if (indice % 8 === 0) {
      const esImagen = indice % 16 === 0;
      const nombre = esImagen ? `captura-${indice + 1}.png` : `documento-${indice + 1}.pdf`;
      const tipoMime = esImagen ? 'image/png' : 'application/pdf';
      adjuntos.push(
        guardarAdjunto(
          nombre,
          tipoMime,
          solicitante.nombreCompleto,
          peticion.fechaCreacion,
          crearBlobSimulado(tipoMime, indice),
        ),
      );
    }

    const fechaResolucion =
      peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA'
        ? peticion.fechaActualizacion
        : null;
    const fechaCierre = peticion.estado === 'CERRADA' ? peticion.fechaActualizacion : null;
    // Las evaluaciones se asocian a peticiones cerradas para que los indicadores usen datos de origen.
    const evaluacion =
      peticion.estado === 'CERRADA' &&
      indice % 2 === 1 &&
      !(peticion.solicitante.id === 2 && indice === 17)
        ? {
            calificacion: 3 + (Math.floor(indice / 6) % 3),
            comentario: 'La atención resolvió mi solicitud.',
            fecha: peticion.fechaActualizacion,
          }
        : null;

    detallesPorFolio.set(peticion.folio, {
      descripcion: `Descripción simulada del caso ${indice + 1}: se requiere revisar la situación indicada en el área de ${peticion.area.nombre}.`,
      adjuntos,
      evaluacion,
      fechaResolucion,
      fechaCierre,
    });

    const fechaInicio = Date.parse(peticion.fechaCreacion);
    const fechaFin = Date.parse(peticion.fechaActualizacion);
    const totalComentarios = indice % 6;
    const comentarios: ComentarioPeticion[] = Array.from(
      { length: totalComentarios },
      (_, indiceComentario) => {
        const autor = indiceComentario % 2 === 0 || !responsable ? solicitante : responsable;
        const fecha = new Date(
          fechaInicio +
            Math.floor(
              ((indiceComentario + 1) / (totalComentarios + 1)) * (fechaFin - fechaInicio),
            ),
        ).toISOString();
        const adjuntosComentario: AdjuntoMeta[] = [];
        if ((indice + indiceComentario) % 11 === 0) {
          adjuntosComentario.push(
            guardarAdjunto(
              `evidencia-${indice + 1}-${indiceComentario + 1}.pdf`,
              'application/pdf',
              autor.nombreCompleto,
              fecha,
              crearBlobSimulado('application/pdf', indice + indiceComentario),
            ),
          );
        }
        secuenciaComentario += 1;
        return {
          id: secuenciaComentario,
          texto:
            indiceComentario % 2 === 0
              ? 'Comparto una actualización sobre el caso.'
              : 'Gracias por la información; continuaremos con la revisión.',
          autor: {
            id: autor.id,
            nombreCompleto: autor.nombreCompleto,
            rol: autor.rol.nombre,
          },
          fecha,
          adjuntos: adjuntosComentario,
        };
      },
    );
    comentariosPorFolio.set(peticion.folio, comentarios);

    const movimientos = [
      crearMovimiento(
        peticion.fechaCreacion,
        'CREACION',
        solicitante.nombreCompleto,
        'La petición fue registrada.',
      ),
    ];
    if (responsable) {
      movimientos.push(
        crearMovimiento(
          new Date(Math.min(fechaFin, fechaInicio + 5 * 60_000)).toISOString(),
          'ASIGNACION',
          responsable.nombreCompleto,
          `La petición se asignó a ${responsable.nombreCompleto}.`,
        ),
      );
    }
    if (peticion.estado !== 'ABIERTA') {
      movimientos.push(
        crearMovimiento(
          peticion.fechaActualizacion,
          'CAMBIO_ESTADO',
          responsable?.nombreCompleto ?? solicitante.nombreCompleto,
          `El estado cambió a ${ESTADOS_PETICION[peticion.estado].etiqueta}.`,
        ),
      );
    }
    for (const comentario of comentarios) {
      movimientos.push(
        crearMovimiento(
          comentario.fecha,
          'COMENTARIO',
          comentario.autor.nombreCompleto,
          'Se agregó un comentario.',
        ),
      );
    }
    if (evaluacion) {
      movimientos.push(
        crearMovimiento(
          evaluacion.fecha,
          'EVALUACION',
          solicitante.nombreCompleto,
          `La atención recibió una calificación de ${evaluacion.calificacion} de 5.`,
        ),
      );
    }
    bitacoraPorFolio.set(
      peticion.folio,
      movimientos.sort((primero, segundo) => Date.parse(primero.fecha) - Date.parse(segundo.fecha)),
    );
  });
}

inicializarActividadSimulada();

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => window.setTimeout(resolver, milisegundos));
}

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
}

function crearErrorProblema(
  status: number,
  titulo: string,
  detalle: string,
  instancia: string,
  errors?: Record<string, string>,
): Error & DetalleProblema {
  return Object.assign(new Error(titulo), {
    type: 'about:blank',
    title: titulo,
    status,
    detail: detalle,
    instance: instancia,
    timestamp: new Date().toISOString(),
    ...(errors ? { errors } : {}),
  });
}

function crearErrorCampo(campo: string, mensaje: string): Error & DetalleProblema {
  return crearErrorProblema(400, 'Solicitud no válida', mensaje, '/tickets', { [campo]: mensaje });
}

function obtenerSolicitanteSimulado(tokenAcceso: string | null): Usuario {
  const usuario = obtenerUsuarioAutenticadoSimulado(tokenAcceso);
  if (!usuario) {
    throw crearErrorProblema(
      401,
      'No autorizado',
      'La sesión simulada no está disponible.',
      '/tickets',
    );
  }
  return usuario;
}

function obtenerPeticionPropia(folio: string, tokenAcceso: string | null): PeticionResumen {
  const solicitante = obtenerSolicitanteSimulado(tokenAcceso);
  const peticion = peticiones.find((elemento) => coincidePeticionFolio(elemento, folio));
  if (!peticion || peticion.solicitante.id !== solicitante.id) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición o no tienes acceso a ella.',
      `/tickets/${folio}`,
    );
  }
  return peticion;
}

function obtenerPeticionVisible(folio: string, tokenAcceso: string | null): PeticionResumen {
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const peticion = peticiones.find((elemento) => coincidePeticionFolio(elemento, folio));
  if (
    !peticion ||
    (peticion.solicitante.id !== usuario.id && !usuarioPuedeAtenderArea(usuario, peticion.area.id))
  ) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición o no tienes acceso a ella.',
      `/tickets/${folio}`,
    );
  }
  return peticion;
}

function crearDetallePeticion(
  peticion: PeticionResumen,
  tokenAcceso: string | null,
): PeticionDetalle {
  const solicitante = obtenerSolicitanteSimulado(tokenAcceso);
  const datos = detallesPorFolio.get(peticion.folio);
  if (!datos) {
    throw new Error(`Faltan datos simulados de detalle para ${peticion.folio}.`);
  }
  const esSolicitante = peticion.solicitante.id === solicitante.id;
  const puedeOperar = usuarioPuedeAtenderArea(solicitante, peticion.area.id);
  return {
    ...clonarPeticion(peticion),
    descripcion: datos.descripcion,
    adjuntos: datos.adjuntos.map(clonarAdjunto),
    evaluacion: datos.evaluacion ? { ...datos.evaluacion } : null,
    fechaResolucion: datos.fechaResolucion,
    fechaCierre: datos.fechaCierre,
    permisos: {
      puedeComentar: peticion.estado !== 'CERRADA' && (esSolicitante || puedeOperar),
      puedeConfirmar: peticion.estado === 'RESUELTA' && esSolicitante,
      puedeReabrir: peticion.estado === 'RESUELTA' && esSolicitante,
      puedeEvaluar: peticion.estado === 'CERRADA' && esSolicitante && datos.evaluacion === null,
    },
    permisosOperativos: calcularPermisosOperativos(peticion, solicitante),
  };
}

function usuarioPuedeAtenderArea(usuario: Usuario, areaId: number): boolean {
  return usuario.rol.alcanceGlobal || (usuario.rol.esAreaOperativa && usuario.area?.id === areaId);
}

function calcularPermisosOperativos(
  peticion: PeticionResumen,
  usuario: Usuario,
): PermisosOperativosPeticion {
  const puedeOperar = usuarioPuedeAtenderArea(usuario, peticion.area.id);
  const estadoAbierto = peticion.estado !== 'RESUELTA' && peticion.estado !== 'CERRADA';
  const transicionesPermitidas = puedeOperar ? ESTADOS_SIGUIENTES_PETICION[peticion.estado] : [];
  return {
    puedeAsignar:
      puedeOperar && !peticion.responsable && ['ABIERTA', 'EN_REVISION'].includes(peticion.estado),
    puedeReasignar: puedeOperar && Boolean(peticion.responsable) && estadoAbierto,
    puedeReenviar: puedeOperar && estadoAbierto,
    transicionesPermitidas,
  };
}

function conPermisosOperativos(peticion: PeticionResumen, usuario: Usuario): PeticionResumen {
  return {
    ...clonarPeticion(peticion),
    permisosOperativos: calcularPermisosOperativos(peticion, usuario),
  };
}

function buscarCatalogosActivos(datos: SolicitudCrearPeticion): {
  area: AreaAdmin;
  tipo: TipoIncidenciaAdmin;
  prioridad: PrioridadAdmin;
} {
  const catalogos = obtenerCatalogosSimulados();
  const area = catalogos.areas.find((elemento) => elemento.id === datos.areaId);
  if (!area || !area.activo) {
    throw crearErrorCampo('areaId', 'El área no está disponible.');
  }

  const tipo = catalogos.tiposIncidencia.find((elemento) => elemento.id === datos.tipoIncidenciaId);
  if (!tipo || !tipo.activo) {
    throw crearErrorCampo('tipoIncidenciaId', 'El tipo de incidencia no está disponible.');
  }
  if (tipo.areaId !== area.id) {
    throw crearErrorCampo('tipoIncidenciaId', 'El tipo de incidencia no pertenece al área.');
  }

  const prioridad = catalogos.prioridades.find((elemento) => elemento.id === datos.prioridadId);
  if (!prioridad || !prioridad.activo) {
    throw crearErrorCampo('prioridadId', 'La prioridad no está disponible.');
  }

  return { area, tipo, prioridad };
}

function validarAdjuntos(archivos: File[]): void {
  if (archivos.length > MAX_ADJUNTOS) {
    throw crearErrorCampo('archivos', 'Puedes adjuntar hasta 3 archivos.');
  }
  for (const archivo of archivos) {
    const motivo = obtenerMotivoRechazoArchivo(archivo);
    if (motivo) {
      throw crearErrorCampo('archivos', motivo);
    }
  }
}

function obtenerSiguienteFolio(): string {
  secuenciaFolio += 1;
  return crearFolioCompatibilidad(secuenciaFolio, new Date().getFullYear());
}

function crearAdjuntosDeArchivos(archivos: File[], autor: string, fecha: string): AdjuntoMeta[] {
  return archivos.map((archivo) =>
    guardarAdjunto(
      archivo.name,
      archivo.type,
      autor,
      fecha,
      archivo.slice(0, archivo.size, archivo.type),
    ),
  );
}

function guardarPeticion(actualizada: PeticionResumen): void {
  peticiones = peticiones.map((peticion) =>
    peticion.folio === actualizada.folio ? clonarPeticion(actualizada) : peticion,
  );
}

function agregarMovimiento(
  folio: string,
  tipo: TipoMovimientoBitacora,
  usuario: string,
  detalle: string,
): void {
  const movimientos = bitacoraPorFolio.get(folio) ?? [];
  movimientos.push(crearMovimiento(new Date().toISOString(), tipo, usuario, detalle));
  movimientos.sort((primero, segundo) => Date.parse(primero.fecha) - Date.parse(segundo.fecha));
  bitacoraPorFolio.set(folio, movimientos);
}

function filtrarPeticionesMias(
  solicitanteId: number,
  filtros: FiltrosMisPeticiones,
): PeticionResumen[] {
  const termino = normalizarTexto(filtros.search ?? '');
  const estadoGrupo =
    filtros.grupoEstado === 'EN_CURSO'
      ? new Set<EstadoPeticion>(['ABIERTA', 'EN_REVISION', 'EN_PROCESO', 'EN_ESPERA'])
      : filtros.grupoEstado === 'RESUELTAS'
        ? new Set<EstadoPeticion>(['RESUELTA'])
        : filtros.grupoEstado === 'CERRADAS'
          ? new Set<EstadoPeticion>(['CERRADA'])
          : null;
  const desde = filtros.desde ? Date.parse(filtros.desde) : Number.NEGATIVE_INFINITY;
  const hasta = filtros.hasta ? Date.parse(filtros.hasta) : Number.POSITIVE_INFINITY;
  const ahora = Date.now();

  return peticiones.filter((peticion) => {
    const fechaCreacion = Date.parse(peticion.fechaCreacion);
    const vencida = Date.parse(peticion.fechaVencimiento) < ahora;
    return (
      peticion.solicitante.id === solicitanteId &&
      (!filtros.estado || peticion.estado === filtros.estado) &&
      (!estadoGrupo || estadoGrupo.has(peticion.estado)) &&
      (!filtros.areaId || peticion.area.id === filtros.areaId) &&
      (!filtros.prioridadId || peticion.prioridad.id === filtros.prioridadId) &&
      fechaCreacion >= desde &&
      fechaCreacion <= hasta &&
      (!filtros.soloVencidas ||
        (vencida && peticion.estado !== 'RESUELTA' && peticion.estado !== 'CERRADA')) &&
      (!filtros.soloPorEvaluar ||
        (peticion.estado === 'CERRADA' && !detallesPorFolio.get(peticion.folio)?.evaluacion)) &&
      normalizarTexto(`${peticion.folio} ${peticion.asunto}`).includes(termino)
    );
  });
}

function paginarPeticiones(
  origen: PeticionResumen[],
  filtros: FiltrosPeticionesApi,
): RespuestaPaginada<PeticionResumen> {
  const pagina = Math.max(0, filtros.page ?? 0);
  const tamano = Math.max(1, filtros.size ?? 10);
  const termino = normalizarTexto(filtros.search ?? '');
  const filtradas = origen
    .filter((peticion) => !filtros.estado || peticion.estado === filtros.estado)
    .filter((peticion) => !filtros.areaId || peticion.area.id === filtros.areaId)
    .filter((peticion) => !filtros.prioridadId || peticion.prioridad.id === filtros.prioridadId)
    .filter((peticion) =>
      normalizarTexto(
        `${peticion.folio} ${peticion.asunto} ${peticion.area.nombre} ${peticion.tipoIncidencia.nombre} ${peticion.solicitante.nombreCompleto}`,
      ).includes(termino),
    );
  const totalElements = filtradas.length;
  const totalPages = Math.ceil(totalElements / tamano);

  return {
    content: filtradas.slice(pagina * tamano, (pagina + 1) * tamano).map(clonarPeticion),
    page: pagina,
    size: tamano,
    totalElements,
    totalPages,
    last: totalPages === 0 || pagina >= totalPages - 1,
  };
}

export async function listarTodas(
  filtros: FiltrosPeticionesApi = {},
): Promise<RespuestaPaginada<PeticionResumen>> {
  await esperar(300);
  return paginarPeticiones(peticiones, filtros);
}

export async function listarMiasComoUsuarioSimulado(
  filtros: FiltrosMisPeticiones,
  tokenAcceso: string | null,
): Promise<RespuestaPaginada<PeticionResumen>> {
  await esperar(350);
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  return paginarPeticiones(filtrarPeticionesMias(usuario.id, filtros), filtros);
}

export function obtenerFoliosSimuladosParaUsuario(usuarioId: number): string[] {
  return peticiones
    .filter((peticion) => peticion.solicitante.id === usuarioId)
    .map((peticion) => peticion.folio);
}

export async function listarMias(
  solicitanteId: number,
  filtros: FiltrosPeticionesApi = {},
): Promise<RespuestaPaginada<PeticionResumen>> {
  await esperar(300);
  return paginarPeticiones(
    peticiones.filter((peticion) => peticion.solicitante.id === solicitanteId),
    filtros,
  );
}

export async function listarBandeja(
  areaId: number,
  filtros: FiltrosPeticionesApi = {},
): Promise<RespuestaPaginada<PeticionResumen>> {
  await esperar(300);
  return paginarPeticiones(
    peticiones.filter((peticion) => peticion.area.id === areaId),
    filtros,
  );
}

export async function listarBandejaComoUsuarioSimulado(
  filtros: FiltrosBandeja,
  tokenAcceso: string | null,
): Promise<RespuestaPaginada<PeticionResumen>> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  if (!usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No tienes permiso para consultar una bandeja operativa.',
      '/tickets/bandeja',
    );
  }
  const filtradas = filtrarBandeja(filtros, usuario);
  const pagina = paginarPeticiones(filtradas, {
    page: filtros.page,
    size: filtros.size,
  });
  return {
    ...pagina,
    content: pagina.content.map((peticion) => conPermisosOperativos(peticion, usuario)),
  };
}

function esperarLatenciaBandeja(): Promise<void> {
  return esperar(300 + Math.floor(Math.random() * 301));
}

function filtrarBandeja(filtros: FiltrosBandeja, usuario: Usuario): PeticionResumen[] {
  const areaForzada = usuario.rol.alcanceGlobal ? filtros.areaId : usuario.area?.id;
  const termino = normalizarTexto(filtros.search ?? '');
  const desde = filtros.desde ? (aaaaMmDdAFecha(filtros.desde)?.getTime() ?? 0) : 0;
  const hastaFecha = filtros.hasta ? aaaaMmDdAFecha(filtros.hasta) : undefined;
  hastaFecha?.setHours(23, 59, 59, 999);
  const hasta = hastaFecha?.getTime() ?? Number.POSITIVE_INFINITY;
  const ahora = Date.now();
  const filtradas = peticiones.filter((peticion) => {
    const umbralPorcentaje = obtenerConfiguracionSimulada(
      peticion.area.id,
    ).umbralProximaAVencerPorcentaje;
    const vencida =
      Date.parse(peticion.fechaVencimiento) < ahora &&
      peticion.estado !== 'RESUELTA' &&
      peticion.estado !== 'CERRADA';
    const restanteMs = Date.parse(peticion.fechaVencimiento) - ahora;
    const proximaAVencer =
      restanteMs >= 0 &&
      restanteMs <= peticion.prioridad.tiempoObjetivoMinutos * 60_000 * (umbralPorcentaje / 100) &&
      !['RESUELTA', 'CERRADA'].includes(peticion.estado);
    const coincideResponsable =
      !filtros.responsable ||
      filtros.responsable === 'TODOS' ||
      (filtros.responsable === 'SIN_ASIGNAR' && !peticion.responsable) ||
      (filtros.responsable === 'MIOS' && peticion.responsable?.id === usuario.id) ||
      (typeof filtros.responsable === 'number' && peticion.responsable?.id === filtros.responsable);
    return (
      (!areaForzada || peticion.area.id === areaForzada) &&
      (!filtros.estado || peticion.estado === filtros.estado) &&
      (!filtros.tipoIncidenciaId || peticion.tipoIncidencia.id === filtros.tipoIncidenciaId) &&
      (!filtros.prioridadId || peticion.prioridad.id === filtros.prioridadId) &&
      coincideResponsable &&
      Date.parse(peticion.fechaCreacion) >= desde &&
      Date.parse(peticion.fechaCreacion) <= hasta &&
      (!filtros.soloVencidas || vencida) &&
      (!filtros.soloAlertasVencimiento || vencida || proximaAVencer) &&
      normalizarTexto(
        `${peticion.folio} ${peticion.asunto} ${peticion.tipoIncidencia.nombre} ${peticion.solicitante.nombreCompleto} ${peticion.responsable?.nombreCompleto ?? ''}`,
      ).includes(termino)
    );
  });
  const orden = filtros.orden ?? 'VENCIMIENTO_ASC';
  return filtradas.sort((primero, segundo) => {
    if (orden === 'CREACION_DESC') {
      return Date.parse(segundo.fechaCreacion) - Date.parse(primero.fechaCreacion);
    }
    if (orden === 'PRIORIDAD_DESC') {
      return primero.prioridad.tiempoObjetivoMinutos - segundo.prioridad.tiempoObjetivoMinutos;
    }
    return Date.parse(primero.fechaVencimiento) - Date.parse(segundo.fechaVencimiento);
  });
}

export function obtenerAlertasVencimientoParaUsuarioSimulado(usuarioId: number) {
  const usuario = [
    ...obtenerUsuariosAutenticacionSimulados(),
    ...obtenerUsuariosAdministrativosSimulados(),
  ].find((persona) => persona.id === usuarioId);
  if (!usuario || (!usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal)) return [];

  const ahora = Date.now();
  return peticiones.flatMap((peticion) => {
    const umbral =
      obtenerConfiguracionSimulada(peticion.area.id).umbralProximaAVencerPorcentaje / 100;
    if (['RESUELTA', 'CERRADA'].includes(peticion.estado)) return [];
    const puedeVer =
      usuario.rol.alcanceGlobal ||
      peticion.responsable?.id === usuario.id ||
      (usuario.area !== null && peticion.area.id === usuario.area.id);
    if (!puedeVer) return [];

    const restante = Date.parse(peticion.fechaVencimiento) - ahora;
    const vencida = restante < 0;
    const proxima =
      restante >= 0 && restante <= peticion.prioridad.tiempoObjetivoMinutos * 60_000 * umbral;
    if (!vencida && !proxima) return [];
    return [
      {
        tipo: vencida ? ('VENCIDA' as const) : ('PROXIMA_A_VENCER' as const),
        folio: peticion.folio,
      },
    ];
  });
}

export function obtenerResumenAlertasVencimientoSimulado(usuarioId: number) {
  const alertas = obtenerAlertasVencimientoParaUsuarioSimulado(usuarioId);
  return {
    vencidas: alertas.filter((alerta) => alerta.tipo === 'VENCIDA').length,
    porVencer: alertas.filter((alerta) => alerta.tipo === 'PROXIMA_A_VENCER').length,
  };
}

export async function obtenerConteoEstadosBandejaComoUsuarioSimulado(
  filtros: FiltrosConteoEstadosBandeja,
  tokenAcceso: string | null,
): Promise<Partial<Record<EstadoPeticion, number>>> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  if (!usuario.rol.esAreaOperativa && !usuario.rol.alcanceGlobal) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No tienes permiso para esta consulta.',
      '/tickets/bandeja/conteo-estados',
    );
  }
  const conteos: Partial<Record<EstadoPeticion, number>> = {};
  for (const peticion of filtrarBandeja({ page: 0, size: 1, ...filtros }, usuario)) {
    conteos[peticion.estado] = (conteos[peticion.estado] ?? 0) + 1;
  }
  return conteos;
}

export async function listarPersonalAreaComoUsuarioSimulado(
  areaId: number,
  tokenAcceso: string | null,
): Promise<ResponsablePeticion[]> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  if (!usuarioPuedeAtenderArea(usuario, areaId)) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No puedes consultar personal de esta área.',
      `/areas/${areaId}/personal`,
    );
  }
  return obtenerPersonalOperativoSimulado()
    .filter((persona) => persona.area?.id === areaId)
    .map((persona) => ({
      id: persona.id,
      nombreCompleto: persona.nombreCompleto,
      cargaActiva: peticiones.filter(
        (peticion) =>
          peticion.responsable?.id === persona.id &&
          peticion.estado !== 'RESUELTA' &&
          peticion.estado !== 'CERRADA',
      ).length,
    }));
}

export async function obtenerPorFolio(folio: string): Promise<PeticionResumen> {
  await esperar(300);
  const peticion = peticiones.find((elemento) => coincidePeticionFolio(elemento, folio));
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      `/tickets/${folio}`,
    );
  }
  return clonarPeticion(peticion);
}

export async function obtenerDetalleComoUsuarioSimulado(
  folio: string,
  tokenAcceso: string | null,
): Promise<PeticionDetalle> {
  await esperar(350);
  return crearDetallePeticion(obtenerPeticionVisible(folio, tokenAcceso), tokenAcceso);
}

export async function listarComentariosComoUsuarioSimulado(
  folio: string,
  tokenAcceso: string | null,
): Promise<ComentarioPeticion[]> {
  await esperar(300);
  obtenerPeticionVisible(folio, tokenAcceso);
  return (comentariosPorFolio.get(folio) ?? []).map(clonarComentario);
}

export async function listarBitacoraComoUsuarioSimulado(
  folio: string,
  tokenAcceso: string | null,
): Promise<MovimientoBitacora[]> {
  await esperar(300);
  obtenerPeticionVisible(folio, tokenAcceso);
  return (bitacoraPorFolio.get(folio) ?? []).map(clonarMovimiento);
}

export async function descargarAdjuntoComoUsuarioSimulado(
  folio: string,
  id: number,
  tokenAcceso: string | null,
): Promise<Blob> {
  await esperar(300);
  obtenerPeticionVisible(folio, tokenAcceso);
  const adjuntosPeticion = detallesPorFolio.get(folio)?.adjuntos ?? [];
  const adjuntosComentarios =
    comentariosPorFolio.get(folio)?.flatMap((comentario) => comentario.adjuntos) ?? [];
  if (![...adjuntosPeticion, ...adjuntosComentarios].some((adjunto) => adjunto.id === id)) {
    throw crearErrorProblema(
      404,
      'Archivo no encontrado',
      'No se encontró el archivo.',
      `/tickets/${folio}/adjuntos/${id}`,
    );
  }
  const blob = blobsAdjuntos.get(id);
  if (!blob) {
    throw new Error(`Falta el blob simulado del adjunto ${id}.`);
  }
  return blob;
}

export async function crear(
  datos: SolicitudCrearPeticion,
  archivos: File[],
  opciones: OpcionesCrearPeticionSimulada,
): Promise<PeticionResumen> {
  const pasosProgreso = [20, 40, 60, 80, 100];
  for (const porcentaje of pasosProgreso) {
    await esperar(LATENCIA_PETICION_MS / pasosProgreso.length);
    opciones.alProgresar?.(porcentaje);
  }

  const existente = idempotencias.get(opciones.claveIdempotencia);
  if (existente) {
    return clonarPeticion(existente);
  }

  validarAdjuntos(archivos);
  const { area, tipo, prioridad } = buscarCatalogosActivos(datos);
  const tiempoObjetivoMinutos =
    obtenerConfiguracionSimulada(area.id).tiemposObjetivoPorPrioridad?.[prioridad.id] ??
    prioridad.tiempoObjetivoMinutos;
  const fechaCreacion = new Date();
  // Cálculo simplificado; el backend definirá si usa horario hábil.
  const fechaVencimiento = calcularVencimientoLaboral(
    fechaCreacion,
    tiempoObjetivoMinutos,
    area.id,
  );
  const peticion: PeticionResumen = {
    id: Math.max(0, ...peticiones.map((elemento) => elemento.id)) + 1,
    numero: Math.max(0, ...peticiones.map((elemento) => elemento.numero)) + 1,
    folio: obtenerSiguienteFolio(),
    asunto: datos.asunto,
    estado: 'ABIERTA',
    area: { id: area.id, nombre: area.nombre },
    tipoIncidencia: { id: tipo.id, nombre: tipo.nombre },
    prioridad: {
      id: prioridad.id,
      nombre: prioridad.nombre,
      colorHex: prioridad.colorHex,
      tiempoObjetivoMinutos,
    },
    solicitante: {
      id: opciones.solicitante.id,
      nombreCompleto: opciones.solicitante.nombreCompleto,
    },
    responsable: null,
    fechaCreacion: fechaCreacion.toISOString(),
    fechaVencimiento: fechaVencimiento.toISOString(),
    fechaActualizacion: fechaCreacion.toISOString(),
    permisosOperativos: {
      puedeAsignar: false,
      puedeReasignar: false,
      puedeReenviar: false,
      transicionesPermitidas: [],
    },
  };

  peticiones = [...peticiones, peticion];
  detallesPorFolio.set(peticion.folio, {
    descripcion: datos.descripcion,
    adjuntos: crearAdjuntosDeArchivos(
      archivos,
      opciones.solicitante.nombreCompleto,
      peticion.fechaCreacion,
    ),
    evaluacion: null,
    fechaResolucion: null,
    fechaCierre: null,
  });
  comentariosPorFolio.set(peticion.folio, []);
  bitacoraPorFolio.set(peticion.folio, [
    crearMovimiento(
      peticion.fechaCreacion,
      'CREACION',
      opciones.solicitante.nombreCompleto,
      'La petición fue registrada.',
    ),
  ]);
  idempotencias.set(opciones.claveIdempotencia, clonarPeticion(peticion));
  return clonarPeticion(peticion);
}

export async function crearComoUsuarioSimulado(
  datos: SolicitudCrearPeticion,
  archivos: File[],
  claveIdempotencia: string,
  tokenAcceso: string | null,
  alProgresar?: (porcentaje: number) => void,
): Promise<PeticionResumen> {
  const solicitante = obtenerSolicitanteSimulado(tokenAcceso);
  const yaExistia = idempotencias.has(claveIdempotencia);
  const peticion = await crear(datos, archivos, {
    claveIdempotencia,
    solicitante,
    alProgresar,
  });
  if (!yaExistia) {
    const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
    notificaciones.agregarNotificacionSimulada(solicitante.id, {
      tipo: 'PETICION_REGISTRADA',
      titulo: 'Petición registrada',
      mensaje: 'Tu petición fue registrada y está lista para su seguimiento.',
      folio: peticion.folio,
    });
  }
  return peticion;
}

export async function crearComentarioComoUsuarioSimulado(
  folio: string,
  texto: string,
  archivos: File[],
  claveIdempotencia: string,
  tokenAcceso: string | null,
  alProgresar?: (porcentaje: number) => void,
): Promise<ComentarioPeticion> {
  const clave = `${folio}:${claveIdempotencia}`;
  const yaExistia = idempotenciasComentarios.has(clave);
  for (const porcentaje of [25, 50, 75, 100]) {
    await esperar(100);
    alProgresar?.(porcentaje);
  }

  const peticion = obtenerPeticionVisible(folio, tokenAcceso);
  const existente = idempotenciasComentarios.get(clave);
  if (existente) {
    return clonarComentario(existente);
  }
  if (peticion.estado === 'CERRADA') {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'La petición está cerrada.',
      `/tickets/${folio}/comentarios`,
    );
  }
  const textoNormalizado = texto.trim();
  if (textoNormalizado.length < 1 || textoNormalizado.length > 2000) {
    throw crearErrorCampo('texto', 'El comentario debe tener entre 1 y 2000 caracteres.');
  }
  validarAdjuntos(archivos);
  const autor = obtenerSolicitanteSimulado(tokenAcceso);
  const fecha = new Date().toISOString();
  const comentario: ComentarioPeticion = {
    id: ++secuenciaComentario,
    texto: textoNormalizado,
    autor: {
      id: autor.id,
      nombreCompleto: autor.nombreCompleto,
      rol: autor.rol.nombre,
    },
    fecha,
    adjuntos: crearAdjuntosDeArchivos(archivos, autor.nombreCompleto, fecha),
  };
  const comentarios = comentariosPorFolio.get(folio) ?? [];
  comentariosPorFolio.set(folio, [...comentarios, comentario]);
  idempotenciasComentarios.set(clave, clonarComentario(comentario));
  agregarMovimiento(folio, 'COMENTARIO', autor.nombreCompleto, 'Se agregó un comentario.');
  if (comentario.adjuntos.length > 0) {
    agregarMovimiento(
      folio,
      'ADJUNTO',
      autor.nombreCompleto,
      'Se agregaron archivos al comentario.',
    );
  }
  guardarPeticion({ ...peticion, fechaActualizacion: fecha });
  const destinatarioId =
    autor.id === peticion.solicitante.id ? peticion.responsable?.id : peticion.solicitante.id;
  if (!yaExistia && destinatarioId !== undefined) {
    const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
    notificaciones.agregarNotificacionSimulada(destinatarioId, {
      tipo: 'NUEVO_COMENTARIO',
      titulo: 'Nuevo comentario',
      mensaje: `Hay un comentario nuevo en la petición ${folio}.`,
      folio,
    });
  }
  return clonarComentario(comentario);
}

export async function confirmarComoUsuarioSimulado(
  folio: string,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperar(350);
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:confirmar:${folio}:${claveIdempotencia}`;
  if (idempotenciasAccionesSolicitante.has(clave)) {
    return;
  }
  const peticion = obtenerPeticionPropia(folio, tokenAcceso);
  if (peticion.estado !== 'RESUELTA') {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No se puede confirmar esta petición.',
      `/tickets/${folio}/confirmar`,
    );
  }
  const fecha = new Date().toISOString();
  const datos = detallesPorFolio.get(folio);
  if (!datos) {
    throw new Error(`Faltan datos simulados de detalle para ${folio}.`);
  }
  detallesPorFolio.set(folio, { ...datos, fechaCierre: fecha });
  guardarPeticion({ ...peticion, estado: 'CERRADA', fechaActualizacion: fecha });
  idempotenciasAccionesSolicitante.add(clave);
  agregarMovimiento(
    folio,
    'CONFIRMACION',
    usuario.nombreCompleto,
    'El solicitante confirmó la solución.',
  );
  if (peticion.responsable) {
    const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
    notificaciones.agregarNotificacionSimulada(peticion.responsable.id, {
      tipo: 'CAMBIO_ESTADO',
      titulo: 'Petición confirmada',
      mensaje: `El solicitante confirmó la solución de la petición ${folio}.`,
      folio,
    });
  }
}

export async function reabrirComoUsuarioSimulado(
  folio: string,
  motivo: string,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperar(350);
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:reabrir:${folio}:${claveIdempotencia}`;
  if (idempotenciasAccionesSolicitante.has(clave)) {
    return;
  }
  const motivoNormalizado = motivo.trim();
  if (motivoNormalizado.length < 10 || motivoNormalizado.length > 500) {
    throw crearErrorCampo('motivo', 'El motivo debe tener entre 10 y 500 caracteres.');
  }
  const peticion = obtenerPeticionPropia(folio, tokenAcceso);
  if (peticion.estado !== 'RESUELTA') {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No se puede reabrir esta petición.',
      `/tickets/${folio}/reabrir`,
    );
  }
  const fecha = new Date().toISOString();
  const datos = detallesPorFolio.get(folio);
  if (!datos) {
    throw new Error(`Faltan datos simulados de detalle para ${folio}.`);
  }
  detallesPorFolio.set(folio, { ...datos, fechaResolucion: null, fechaCierre: null });
  guardarPeticion({ ...peticion, estado: 'ABIERTA', fechaActualizacion: fecha });
  idempotenciasAccionesSolicitante.add(clave);
  agregarMovimiento(folio, 'REAPERTURA', usuario.nombreCompleto, motivoNormalizado);
  if (peticion.responsable) {
    const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
    notificaciones.agregarNotificacionSimulada(peticion.responsable.id, {
      tipo: 'CAMBIO_ESTADO',
      titulo: 'Petición reabierta',
      mensaje: `El solicitante reabrió la petición ${folio}.`,
      folio,
    });
  }
}

export async function evaluarComoUsuarioSimulado(
  folio: string,
  solicitud: { calificacion: number; comentario?: string },
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperar(350);
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:evaluar:${folio}:${claveIdempotencia}`;
  if (idempotenciasAccionesSolicitante.has(clave)) {
    return;
  }
  const peticion = obtenerPeticionPropia(folio, tokenAcceso);
  if (peticion.estado !== 'CERRADA') {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'La evaluación solo está disponible al cerrar la petición.',
      `/tickets/${folio}/evaluacion`,
    );
  }
  if (
    !Number.isInteger(solicitud.calificacion) ||
    solicitud.calificacion < 1 ||
    solicitud.calificacion > 5
  ) {
    throw crearErrorCampo('calificacion', 'Selecciona una calificación del 1 al 5.');
  }
  const comentario = solicitud.comentario?.trim();
  if (comentario && comentario.length > 500) {
    throw crearErrorCampo('comentario', 'El comentario no puede superar 500 caracteres.');
  }
  const datos = detallesPorFolio.get(folio);
  if (!datos) {
    throw new Error(`Faltan datos simulados de detalle para ${folio}.`);
  }
  if (datos.evaluacion) {
    throw crearErrorProblema(
      409,
      'Evaluación existente',
      'La petición ya tiene una evaluación.',
      `/tickets/${folio}/evaluacion`,
    );
  }
  const fecha = new Date().toISOString();
  const evaluacion: EvaluacionPeticion = {
    calificacion: solicitud.calificacion,
    comentario: comentario || null,
    fecha,
  };
  detallesPorFolio.set(folio, { ...datos, evaluacion });
  guardarPeticion({ ...peticion, fechaActualizacion: fecha });
  idempotenciasAccionesSolicitante.add(clave);
  agregarMovimiento(
    folio,
    'EVALUACION',
    usuario.nombreCompleto,
    `La atención recibió una calificación de ${evaluacion.calificacion} de 5.`,
  );
  if (peticion.responsable) {
    const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
    notificaciones.agregarNotificacionSimulada(peticion.responsable.id, {
      tipo: 'CAMBIO_ESTADO',
      titulo: 'Petición evaluada',
      mensaje: `El solicitante evaluó la petición ${folio}.`,
      folio,
    });
  }
}

export async function actualizarEstado(
  folio: string,
  estado: EstadoPeticion,
): Promise<PeticionResumen> {
  await esperar(300);
  const peticion = peticiones.find((elemento) => elemento.folio === folio);
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      `/tickets/${folio}`,
    );
  }
  const fechaActualizacion = new Date().toISOString();
  const actualizado: PeticionResumen = {
    ...peticion,
    estado,
    responsable:
      ESTADOS_PETICION[estado].orden < ESTADOS_PETICION.EN_PROCESO.orden
        ? null
        : peticion.responsable,
    fechaActualizacion,
  };
  guardarPeticion(actualizado);
  const datos = detallesPorFolio.get(folio);
  if (datos) {
    detallesPorFolio.set(folio, {
      ...datos,
      fechaResolucion: estado === 'RESUELTA' || estado === 'CERRADA' ? fechaActualizacion : null,
      fechaCierre: estado === 'CERRADA' ? fechaActualizacion : null,
    });
  }
  agregarMovimiento(
    folio,
    'CAMBIO_ESTADO',
    peticion.responsable?.nombreCompleto ?? peticion.solicitante.nombreCompleto,
    `El estado cambió a ${ESTADOS_PETICION[estado].etiqueta}.`,
  );
  return clonarPeticion(actualizado);
}

export async function asignarResponsable(
  folio: string,
  responsable: NonNullable<PeticionResumen['responsable']>,
): Promise<PeticionResumen> {
  await esperar(300);
  const peticion = peticiones.find((elemento) => elemento.folio === folio);
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      `/tickets/${folio}`,
    );
  }

  const actualizado: PeticionResumen = {
    ...peticion,
    responsable: { ...responsable },
    fechaActualizacion: new Date().toISOString(),
  };
  guardarPeticion(actualizado);
  agregarMovimiento(folio, 'ASIGNACION', responsable.nombreCompleto, 'La petición fue asignada.');
  return clonarPeticion(actualizado);
}

export async function cambiarEstadoOperativoComoUsuarioSimulado(
  solicitud: SolicitudCambiarEstadoPeticion,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:estado:${solicitud.folio}:${claveIdempotencia}`;
  if (idempotenciasOperativas.has(clave)) {
    return;
  }
  const peticion = peticiones.find((elemento) => elemento.folio === solicitud.folio);
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      solicitud.folio,
    );
  }
  if (!usuarioPuedeAtenderArea(usuario, peticion.area.id)) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No puedes modificar esta petición.',
      solicitud.folio,
    );
  }
  const estado = solicitud.estado;
  if (!ESTADOS_SIGUIENTES_PETICION[peticion.estado].includes(estado)) {
    throw crearErrorCampo('estado', 'Selecciona un cambio de estado válido.');
  }
  if (estado === 'EN_PROCESO' && !peticion.responsable) {
    throw crearErrorCampo('responsableId', 'Asigna una persona antes de iniciar el proceso.');
  }
  if (estado === 'RESUELTA' && (solicitud.notaResolucion?.trim().length ?? 0) < 20) {
    throw crearErrorCampo(
      'notaResolucion',
      'La nota de resolución debe tener entre 20 y 1000 caracteres.',
    );
  }
  if (estado === 'EN_ESPERA' && (solicitud.motivo?.trim().length ?? 0) < 10) {
    throw crearErrorCampo('motivo', 'El motivo debe tener entre 10 y 255 caracteres.');
  }
  const fechaActualizacion = new Date().toISOString();
  const actualizado: PeticionResumen = {
    ...peticion,
    estado,
    responsable: peticion.responsable,
    fechaActualizacion,
  };
  guardarPeticion(actualizado);
  const datos = detallesPorFolio.get(solicitud.folio);
  if (datos) {
    detallesPorFolio.set(solicitud.folio, {
      ...datos,
      fechaResolucion: estado === 'RESUELTA' ? fechaActualizacion : null,
      fechaCierre: null,
    });
  }
  agregarMovimiento(
    solicitud.folio,
    'CAMBIO_ESTADO',
    usuario.nombreCompleto,
    estado === 'RESUELTA'
      ? `${ESTADOS_PETICION[estado].etiqueta}: ${solicitud.notaResolucion?.trim()}`
      : estado === 'EN_ESPERA'
        ? `${ESTADOS_PETICION[estado].etiqueta}: ${solicitud.motivo?.trim()}`
        : `El estado cambió a ${ESTADOS_PETICION[estado].etiqueta}.`,
  );
  idempotenciasOperativas.set(clave, clonarPeticion(actualizado));
  const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
  notificaciones.agregarNotificacionSimulada(peticion.solicitante.id, {
    tipo: estado === 'RESUELTA' ? 'PETICION_RESUELTA' : 'CAMBIO_ESTADO',
    titulo: estado === 'RESUELTA' ? 'Petición resuelta' : 'Estado actualizado',
    mensaje: `La petición ${solicitud.folio} cambió a ${ESTADOS_PETICION[estado].etiqueta}.`,
    folio: solicitud.folio,
  });
}

export async function asignarResponsableComoUsuarioSimulado(
  folio: string,
  responsableId: number,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:asignacion:${folio}:${claveIdempotencia}`;
  if (idempotenciasOperativas.has(clave)) {
    return;
  }
  const peticion = peticiones.find((elemento) => elemento.folio === folio);
  if (!peticion) {
    throw crearErrorProblema(404, 'Petición no encontrada', 'No se encontró la petición.', folio);
  }
  if (!usuarioPuedeAtenderArea(usuario, peticion.area.id)) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No puedes modificar esta petición.',
      folio,
    );
  }
  if (!calcularPermisosOperativos(peticion, usuario).puedeAsignar) {
    throw crearErrorCampo('responsableId', 'Esta petición no admite una asignación.');
  }
  const responsable = obtenerPersonalOperativoSimulado().find(
    (candidato) => candidato.id === responsableId && candidato.area?.id === peticion.area.id,
  );
  if (!responsable) {
    throw crearErrorCampo('responsableId', 'Selecciona una persona activa de tu área.');
  }
  const actualizado: PeticionResumen = {
    ...peticion,
    estado: 'EN_PROCESO',
    responsable: { id: responsable.id, nombreCompleto: responsable.nombreCompleto },
    fechaActualizacion: new Date().toISOString(),
  };
  guardarPeticion(actualizado);
  agregarMovimiento(
    folio,
    peticion.responsable ? 'REASIGNACION' : 'ASIGNACION',
    usuario.nombreCompleto,
    peticion.responsable
      ? `La petición se reasignó a ${responsable.nombreCompleto}.`
      : `La petición se asignó a ${responsable.nombreCompleto}.`,
  );
  idempotenciasOperativas.set(clave, clonarPeticion(actualizado));
  const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
  notificaciones.agregarNotificacionSimulada(peticion.solicitante.id, {
    tipo: 'ASIGNACION',
    titulo: 'Petición asignada',
    mensaje: `Se asignó un responsable a la petición ${folio}.`,
    folio,
  });
  notificaciones.agregarNotificacionSimulada(responsable.id, {
    tipo: 'ASIGNACION',
    titulo: 'Nueva petición asignada',
    mensaje: `Se te asignó la petición ${folio}.`,
    folio,
  });
}

export async function reasignarResponsableComoUsuarioSimulado(
  solicitud: SolicitudReasignarPeticion,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:reasignacion:${solicitud.folio}:${claveIdempotencia}`;
  if (idempotenciasOperativas.has(clave)) {
    return;
  }
  const peticion = peticiones.find((elemento) => elemento.folio === solicitud.folio);
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      solicitud.folio,
    );
  }
  if (!usuarioPuedeAtenderArea(usuario, peticion.area.id)) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No puedes modificar esta petición.',
      solicitud.folio,
    );
  }
  const motivo = solicitud.motivo.trim();
  if (motivo.length < 10 || motivo.length > 255) {
    throw crearErrorCampo('motivo', 'El motivo debe tener entre 10 y 255 caracteres.');
  }
  if (!calcularPermisosOperativos(peticion, usuario).puedeReasignar) {
    throw crearErrorCampo('responsableId', 'Esta petición no admite una reasignación.');
  }
  const responsable = obtenerPersonalOperativoSimulado().find(
    (persona) =>
      persona.id === solicitud.responsableId &&
      persona.area?.id === peticion.area.id &&
      persona.id !== peticion.responsable?.id,
  );
  if (!responsable) {
    throw crearErrorCampo('responsableId', 'Selecciona otra persona activa del área.');
  }
  const actualizado = {
    ...peticion,
    responsable: { id: responsable.id, nombreCompleto: responsable.nombreCompleto },
    fechaActualizacion: new Date().toISOString(),
  };
  guardarPeticion(actualizado);
  agregarMovimiento(solicitud.folio, 'REASIGNACION', usuario.nombreCompleto, motivo);
  idempotenciasOperativas.set(clave, clonarPeticion(actualizado));
  const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
  notificaciones.agregarNotificacionSimulada(responsable.id, {
    tipo: 'ASIGNACION',
    titulo: 'Petición asignada',
    mensaje: `Se te reasignó la petición ${solicitud.folio}.`,
    folio: solicitud.folio,
  });
}

export async function reenviarPeticionComoUsuarioSimulado(
  solicitud: SolicitudReenviarPeticion,
  claveIdempotencia: string,
  tokenAcceso: string | null,
): Promise<void> {
  await esperarLatenciaBandeja();
  const usuario = obtenerSolicitanteSimulado(tokenAcceso);
  const clave = `${usuario.id}:reenviar:${solicitud.folio}:${claveIdempotencia}`;
  if (idempotenciasOperativas.has(clave)) {
    return;
  }
  const peticion = peticiones.find((elemento) => elemento.folio === solicitud.folio);
  if (!peticion) {
    throw crearErrorProblema(
      404,
      'Petición no encontrada',
      'No se encontró la petición.',
      solicitud.folio,
    );
  }
  if (!usuarioPuedeAtenderArea(usuario, peticion.area.id)) {
    throw crearErrorProblema(
      403,
      'Acción no permitida',
      'No puedes modificar esta petición.',
      solicitud.folio,
    );
  }
  const motivo = solicitud.motivo.trim();
  if (motivo.length < 10 || motivo.length > 255) {
    throw crearErrorCampo('motivo', 'El motivo debe tener entre 10 y 255 caracteres.');
  }
  if (!calcularPermisosOperativos(peticion, usuario).puedeReenviar) {
    throw crearErrorCampo('areaId', 'Esta petición no admite un reenvío.');
  }
  if (solicitud.areaId === peticion.area.id) {
    throw crearErrorCampo('areaId', 'Selecciona un área distinta a la actual.');
  }
  const catalogos = obtenerCatalogosSimulados();
  const area = catalogos.areas.find(
    (candidata) => candidata.id === solicitud.areaId && candidata.activo,
  );
  const tipo = catalogos.tiposIncidencia.find(
    (candidato) =>
      candidato.id === solicitud.tipoIncidenciaId &&
      candidato.areaId === solicitud.areaId &&
      candidato.activo,
  );
  if (!area) {
    throw crearErrorCampo('areaId', 'Selecciona un área activa.');
  }
  if (!tipo) {
    throw crearErrorCampo('tipoIncidenciaId', 'Selecciona un tipo activo del área destino.');
  }
  const actualizado = {
    ...peticion,
    estado: 'ABIERTA' as const,
    area: { id: area.id, nombre: area.nombre },
    tipoIncidencia: { id: tipo.id, nombre: tipo.nombre },
    responsable: null,
    fechaActualizacion: new Date().toISOString(),
  };
  guardarPeticion(actualizado);
  agregarMovimiento(solicitud.folio, 'REENVIO_AREA', usuario.nombreCompleto, motivo);
  idempotenciasOperativas.set(clave, clonarPeticion(actualizado));
  const notificaciones = await import('@/servicios/simulacion/notificacionesSimuladas');
  notificaciones.agregarNotificacionSimulada(peticion.solicitante.id, {
    tipo: 'REENVIO_AREA',
    titulo: 'Petición reenviada',
    mensaje: `La petición ${solicitud.folio} fue enviada a ${area.nombre}.`,
    folio: solicitud.folio,
  });
}
