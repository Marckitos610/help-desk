// Esquemas de validación para las respuestas de peticiones del API v1.
import { z } from 'zod';
import { ESTADOS_PETICION, ESTADOS_SIGUIENTES_PETICION } from '@/configuracion/estadosPeticion';
import { obtenerUsuarioActual } from '@/servicios/almacenTokens';
import { esRolAdministrador, NOMBRES_ROL } from '@/utilidades/roles';
import { extraerNumeroFolio } from '@/utilidades/folios';
import type {
  ComentarioPeticion,
  EstadoPeticion,
  MovimientoBitacora,
  PermisosOperativosPeticion,
  PermisosPeticion,
  PeticionDetalle,
  PeticionResumen,
} from '@/tipos/peticiones';

const estadoPeticionEsquema = z.enum(
  Object.keys(ESTADOS_PETICION) as [
    keyof typeof ESTADOS_PETICION,
    ...Array<keyof typeof ESTADOS_PETICION>,
  ],
);

const nombreRolEsquema = z.enum(NOMBRES_ROL);

const personaSimpleEsquema = z.object({
  id: z.number().int().positive(),
  nombreCompleto: z.string().min(1),
});

function calcularPermisosOperativos(
  estado: EstadoPeticion,
  areaId: number,
  responsable: { id: number; nombreCompleto: string } | null,
): PermisosOperativosPeticion {
  const usuario = obtenerUsuarioActual();
  if (!usuario) {
    return {
      puedeAsignar: false,
      puedeReasignar: false,
      puedeReenviar: false,
      transicionesPermitidas: [],
    };
  }
  const esAdmin = esRolAdministrador(usuario.rol.nombre);
  const esOperativoArea = usuario.rol.esAreaOperativa && usuario.area?.id === areaId;
  const puedeOperar = esAdmin || esOperativoArea;
  if (!puedeOperar) {
    return {
      puedeAsignar: false,
      puedeReasignar: false,
      puedeReenviar: false,
      transicionesPermitidas: [],
    };
  }
  const abierta = estado !== 'CERRADA';
  return {
    puedeAsignar: abierta && responsable === null,
    puedeReasignar: abierta && responsable !== null,
    puedeReenviar: abierta,
    transicionesPermitidas: ESTADOS_SIGUIENTES_PETICION[estado],
  };
}

function calcularPermisosSolicitante(
  estado: EstadoPeticion,
  solicitanteId: number,
  evaluacion: unknown,
): PermisosPeticion {
  const usuario = obtenerUsuarioActual();
  const esSolicitanteOAdmin =
    Boolean(usuario) &&
    (usuario?.id === solicitanteId || Boolean(usuario && esRolAdministrador(usuario.rol.nombre)));
  return {
    puedeComentar: estado !== 'CERRADA',
    puedeConfirmar: estado === 'RESUELTA' && esSolicitanteOAdmin,
    puedeReabrir: estado === 'RESUELTA' && esSolicitanteOAdmin,
    puedeEvaluar: estado === 'RESUELTA' && evaluacion === null && esSolicitanteOAdmin,
  };
}

const peticionResumenApiRawEsquema = z.object({
  id: z.number().int().positive(),
  numero: z.number().int().positive().optional(),
  folio: z.string().min(1).max(40),
  asunto: z.string().min(1),
  estado: estadoPeticionEsquema,
  area: z.object({ id: z.number().int().positive(), nombre: z.string().min(1) }),
  tipoIncidencia: z.object({ id: z.number().int().positive(), nombre: z.string().min(1) }),
  prioridad: z.object({
    id: z.number().int().positive(),
    nombre: z.string().min(1),
    colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    tiempoObjetivoMinutos: z.number().int().positive().optional(),
  }),
  solicitante: z.object({
    id: z.number().int().positive(),
    nombreCompleto: z.string().min(1),
    rol: z.string().optional(),
  }),
  responsable: personaSimpleEsquema.nullable().optional(),
  asignadoA: personaSimpleEsquema.nullable().optional(),
  fechaCreacion: z.string().datetime({ offset: true }).optional(),
  createdAt: z.string().datetime({ offset: true }).optional(),
  fechaVencimiento: z.string().datetime({ offset: true }).optional(),
  fechaLimiteSla: z.string().datetime({ offset: true }).optional(),
  fechaActualizacion: z.string().datetime({ offset: true }).optional(),
  vencido: z.boolean().optional(),
  porVencer: z.boolean().optional(),
  permisosOperativos: z
    .object({
      puedeAsignar: z.boolean(),
      puedeReasignar: z.boolean(),
      puedeReenviar: z.boolean(),
      transicionesPermitidas: estadoPeticionEsquema.array(),
    })
    .optional(),
});

const evaluacionApiEsquema = z
  .object({
    id: z.number().int().positive().optional(),
    calificacion: z.number().int().min(1).max(5),
    comentario: z.string().nullable().optional(),
    fecha: z.string().datetime({ offset: true }).optional(),
    createdAt: z.string().datetime({ offset: true }).optional(),
  })
  .transform((evaluacion) => ({
    calificacion: evaluacion.calificacion,
    comentario: evaluacion.comentario ?? null,
    fecha: evaluacion.fecha ?? evaluacion.createdAt ?? new Date().toISOString(),
  }));

export const adjuntoMetaApiEsquema = z
  .object({
    id: z.number().int().positive(),
    nombre: z.string().min(1).optional(),
    nombreOriginal: z.string().min(1).optional(),
    tamanoBytes: z.number().int().nonnegative(),
    tipoMime: z.string().min(1).optional(),
    mimeType: z.string().min(1).optional(),
    fechaCarga: z.string().datetime({ offset: true }).optional(),
    autor: z.object({ nombreCompleto: z.string().min(1) }).optional(),
    urlDescarga: z.string().optional(),
  })
  .transform((adjunto) => ({
    id: adjunto.id,
    nombre: adjunto.nombre ?? adjunto.nombreOriginal ?? `adjunto-${adjunto.id}`,
    tamanoBytes: adjunto.tamanoBytes,
    tipoMime: adjunto.tipoMime ?? adjunto.mimeType ?? 'application/octet-stream',
    fechaCarga: adjunto.fechaCarga ?? new Date().toISOString(),
    autor: adjunto.autor ?? { nombreCompleto: 'Sistema' },
  }));

function normalizarResumen(
  peticion: z.infer<typeof peticionResumenApiRawEsquema>,
): PeticionResumen {
  const responsable = peticion.responsable ?? peticion.asignadoA ?? null;
  const fechaCreacion =
    peticion.fechaCreacion ?? peticion.createdAt ?? new Date().toISOString();
  const fechaVencimiento =
    peticion.fechaVencimiento ?? peticion.fechaLimiteSla ?? fechaCreacion;
  const fechaActualizacion = peticion.fechaActualizacion ?? fechaCreacion;

  return {
    id: peticion.id,
    numero: peticion.numero ?? extraerNumeroFolio(peticion.folio) ?? peticion.id,
    folio: peticion.folio,
    asunto: peticion.asunto,
    estado: peticion.estado,
    area: peticion.area,
    tipoIncidencia: peticion.tipoIncidencia,
    prioridad: {
      id: peticion.prioridad.id,
      nombre: peticion.prioridad.nombre,
      colorHex: peticion.prioridad.colorHex,
      tiempoObjetivoMinutos: peticion.prioridad.tiempoObjetivoMinutos ?? 60,
    },
    solicitante: {
      id: peticion.solicitante.id,
      nombreCompleto: peticion.solicitante.nombreCompleto,
    },
    responsable,
    fechaCreacion,
    fechaVencimiento,
    fechaActualizacion,
    permisosOperativos:
      peticion.permisosOperativos ??
      calcularPermisosOperativos(peticion.estado, peticion.area.id, responsable),
  };
}

export const peticionResumenApiEsquema = peticionResumenApiRawEsquema.transform(normalizarResumen);

export const peticionDetalleApiEsquema = peticionResumenApiRawEsquema
  .extend({
    descripcion: z.string(),
    adjuntos: z.array(adjuntoMetaApiEsquema).optional(),
    evaluacion: evaluacionApiEsquema.nullable().optional(),
    fechaResolucion: z.string().datetime({ offset: true }).nullable().optional(),
    fechaCierre: z.string().datetime({ offset: true }).nullable().optional(),
    permisos: z
      .object({
        puedeComentar: z.boolean(),
        puedeConfirmar: z.boolean(),
        puedeReabrir: z.boolean(),
        puedeEvaluar: z.boolean(),
      })
      .optional(),
  })
  .transform((peticion): PeticionDetalle => {
    const base = normalizarResumen(peticion);
    const evaluacion = peticion.evaluacion ?? null;
    return {
      ...base,
      descripcion: peticion.descripcion,
      adjuntos: peticion.adjuntos ?? [],
      evaluacion,
      fechaResolucion: peticion.fechaResolucion ?? null,
      fechaCierre: peticion.fechaCierre ?? null,
      permisos:
        peticion.permisos ??
        calcularPermisosSolicitante(base.estado, base.solicitante.id, evaluacion),
    };
  });

export const comentarioApiEsquema = z
  .union([
    z.object({
      id: z.number().int().positive(),
      texto: z.string(),
      autor: z.object({
        id: z.number().int().positive(),
        nombreCompleto: z.string().min(1),
        rol: nombreRolEsquema,
      }),
      fecha: z.string().datetime({ offset: true }),
      adjuntos: z.array(adjuntoMetaApiEsquema),
    }),
    z.object({
      id: z.number().int().positive(),
      usuarioId: z.number().int().positive(),
      usuario: z.string().min(1),
      contenido: z.string(),
      esNotaInterna: z.boolean().optional(),
      createdAt: z.string().datetime({ offset: true }),
    }),
  ])
  .transform((comentario): ComentarioPeticion => {
    if ('texto' in comentario) {
      return comentario;
    }
    return {
      id: comentario.id,
      texto: comentario.contenido,
      autor: {
        id: comentario.usuarioId,
        nombreCompleto: comentario.usuario,
        rol: 'AGENTE',
      },
      fecha: comentario.createdAt,
      adjuntos: [],
    };
  });

const tipoMovimientoEsquema = z.enum([
  'CREACION',
  'CAMBIO_ESTADO',
  'ASIGNACION',
  'REASIGNACION',
  'REENVIO_AREA',
  'CAMBIO_PRIORIDAD',
  'COMENTARIO',
  'ADJUNTO',
  'REAPERTURA',
  'CONFIRMACION',
  'EVALUACION',
  'CIERRE_AUTOMATICO',
]);

function formatearDetalleHistorial(
  valorAnterior: string | null | undefined,
  valorNuevo: string | null | undefined,
  motivo: string | null | undefined,
): string {
  const cambio =
    valorAnterior && valorNuevo
      ? `${valorAnterior} → ${valorNuevo}`
      : (valorNuevo ?? valorAnterior ?? '');
  if (cambio && motivo) {
    return `${cambio} — ${motivo}`;
  }
  return motivo || cambio || 'Movimiento registrado.';
}

export const movimientoBitacoraApiEsquema = z
  .union([
    z.object({
      id: z.number().int().positive(),
      fecha: z.string().datetime({ offset: true }),
      usuario: z.object({ nombreCompleto: z.string().min(1) }),
      tipo: tipoMovimientoEsquema,
      detalle: z.string(),
    }),
    z.object({
      id: z.number().int().positive(),
      tipoMovimiento: tipoMovimientoEsquema,
      valorAnterior: z.string().nullable().optional(),
      valorNuevo: z.string().nullable().optional(),
      motivo: z.string().nullable().optional(),
      usuario: z.string().min(1),
      createdAt: z.string().datetime({ offset: true }),
    }),
  ])
  .transform((movimiento): MovimientoBitacora => {
    if ('detalle' in movimiento) {
      return movimiento;
    }
    return {
      id: movimiento.id,
      fecha: movimiento.createdAt,
      usuario: { nombreCompleto: movimiento.usuario },
      tipo: movimiento.tipoMovimiento,
      detalle: formatearDetalleHistorial(
        movimiento.valorAnterior,
        movimiento.valorNuevo,
        movimiento.motivo,
      ),
    };
  });

export const filtrosMisPeticionesEsquema = z.object({
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  search: z.string().trim().max(120).optional(),
  estado: estadoPeticionEsquema.optional(),
  grupoEstado: z.enum(['TODAS', 'EN_CURSO', 'RESUELTAS', 'CERRADAS']).optional(),
  areaId: z.number().int().positive().optional(),
  prioridadId: z.number().int().positive().optional(),
  desde: z.string().datetime({ offset: true }).optional(),
  hasta: z.string().datetime({ offset: true }).optional(),
  soloVencidas: z.boolean().optional(),
  soloPorEvaluar: z.boolean().optional(),
});
