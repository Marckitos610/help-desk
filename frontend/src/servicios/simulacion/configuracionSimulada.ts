// Valores en memoria para el calendario laboral y los plazos usados en desarrollo.
import type { ConfiguracionGeneral, DiaInhabil } from '@/tipos/sistema';

let configuracion: ConfiguracionGeneral = {
  plazoConfirmacionDias: 3,
  diasInhabiles: [],
  horaInicio: '09:00',
  horaFin: '17:00',
  diasLaborables: [1, 2, 3, 4, 5],
  umbralProximaAVencerPorcentaje: 25,
  tiemposObjetivoPorPrioridad: {},
};
const configuracionesPorArea = new Map<number, Omit<ConfiguracionGeneral, 'diasInhabiles'>>();

async function registrarActividadConfiguracion(
  accion: import('@/tipos/sistema').AccionActividad,
  detalle: string,
  entidadId: string | number,
): Promise<void> {
  const { obtenerTokenAcceso } = await import('@/servicios/almacenTokens');
  const { obtenerUsuarioAutenticadoSimulado } =
    await import('@/servicios/simulacion/autenticacionSimulada');
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (!usuario) return;
  const actividad = await import('@/servicios/simulacion/actividadSimulada');
  actividad.registrarActividad({
    usuarioId: usuario.id,
    accion,
    detalle,
    entidad: 'configuración',
    entidadId,
  });
}

export function obtenerConfiguracionSimulada(areaId: number | null = null): ConfiguracionGeneral {
  const propia = areaId === null ? undefined : configuracionesPorArea.get(areaId);
  const efectiva = propia ?? configuracion;
  return {
    ...efectiva,
    diasInhabiles: configuracion.diasInhabiles.map((dia) => ({ ...dia })),
    diasLaborables: [...efectiva.diasLaborables],
    tiemposObjetivoPorPrioridad: { ...efectiva.tiemposObjetivoPorPrioridad },
    areaId,
    origen: propia ? 'AREA' : 'GENERAL',
    usaConfiguracionPropia: Boolean(propia),
  };
}

export async function guardarConfiguracionSimulada(
  datos: ConfiguracionGeneral,
  areaId: number | null = null,
): Promise<ConfiguracionGeneral> {
  const nuevaConfiguracion = {
    ...datos,
    diasInhabiles: datos.diasInhabiles.map((dia) => ({ ...dia })),
    diasLaborables: [...datos.diasLaborables],
    tiemposObjetivoPorPrioridad: { ...datos.tiemposObjetivoPorPrioridad },
  };
  if (areaId === null) configuracion = nuevaConfiguracion;
  else configuracionesPorArea.set(areaId, nuevaConfiguracion);
  await registrarActividadConfiguracion(
    'CONFIGURACION_EDITADA',
    areaId === null
      ? 'Actualizó la configuración general.'
      : `Actualizó la configuración propia del área ${areaId}.`,
    areaId ?? 'general',
  );
  return obtenerConfiguracionSimulada(areaId);
}

export async function eliminarConfiguracionAreaSimulada(areaId: number): Promise<void> {
  configuracionesPorArea.delete(areaId);
  await registrarActividadConfiguracion(
    'CONFIGURACION_EDITADA',
    `El área ${areaId} volvió a heredar la configuración general.`,
    areaId,
  );
}

export async function aplicarConfiguracionATodasSimulada(): Promise<number> {
  const afectadas = configuracionesPorArea.size;
  configuracionesPorArea.clear();
  await registrarActividadConfiguracion(
    'CONFIGURACION_EDITADA',
    `Aplicó la configuración general a todas las áreas; ${afectadas} configuraciones propias eliminadas.`,
    'todas',
  );
  return afectadas;
}

export async function agregarDiaInhabilSimulado(dia: DiaInhabil): Promise<ConfiguracionGeneral> {
  const yaExiste = configuracion.diasInhabiles.some((existente) => existente.fecha === dia.fecha);
  if (!yaExiste) {
    configuracion.diasInhabiles = [...configuracion.diasInhabiles, { ...dia }].sort((a, b) =>
      a.fecha.localeCompare(b.fecha),
    );
    await registrarActividadConfiguracion(
      'DIA_INHABIL_AGREGADO',
      `Agregó el día inhábil ${dia.fecha}: ${dia.descripcion}.`,
      dia.fecha,
    );
  }
  return obtenerConfiguracionSimulada();
}

export async function quitarDiaInhabilSimulado(fecha: string): Promise<ConfiguracionGeneral> {
  const existia = configuracion.diasInhabiles.some((dia) => dia.fecha === fecha);
  configuracion.diasInhabiles = configuracion.diasInhabiles.filter((dia) => dia.fecha !== fecha);
  if (existia)
    await registrarActividadConfiguracion(
      'DIA_INHABIL_ELIMINADO',
      `Eliminó el día inhábil ${fecha}.`,
      fecha,
    );
  return obtenerConfiguracionSimulada();
}

function siguienteJornada(fecha: Date): Date {
  const siguiente = new Date(fecha);
  siguiente.setDate(siguiente.getDate() + 1);
  siguiente.setHours(0, 0, 0, 0);
  return siguiente;
}

function esDiaLaborable(fecha: Date, diasLaborables: number[]): boolean {
  const fechaTexto = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  return (
    diasLaborables.includes(fecha.getDay()) &&
    !configuracion.diasInhabiles.some((dia) => dia.fecha === fechaTexto)
  );
}

function minutosDeHora(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

export function calcularVencimientoLaboral(
  fechaBase: Date,
  minutosObjetivo: number,
  areaId: number | null = null,
): Date {
  const efectiva = obtenerConfiguracionSimulada(areaId);
  const inicioJornada = minutosDeHora(efectiva.horaInicio);
  const finJornada = minutosDeHora(efectiva.horaFin);
  let restantes = Math.max(0, minutosObjetivo);
  let cursor = new Date(fechaBase);

  for (let intentos = 0; intentos < 740; intentos += 1) {
    if (!esDiaLaborable(cursor, efectiva.diasLaborables)) {
      cursor = siguienteJornada(cursor);
      continue;
    }
    const minutoActual = cursor.getHours() * 60 + cursor.getMinutes();
    if (minutoActual >= finJornada) {
      cursor = siguienteJornada(cursor);
      continue;
    }
    if (minutoActual < inicioJornada) {
      cursor.setHours(Math.floor(inicioJornada / 60), inicioJornada % 60, 0, 0);
    }
    const minutoJornada = cursor.getHours() * 60 + cursor.getMinutes();
    const disponibles = finJornada - minutoJornada;
    if (restantes <= disponibles) {
      cursor.setMinutes(cursor.getMinutes() + restantes);
      return cursor;
    }
    restantes -= disponibles;
    cursor = siguienteJornada(cursor);
  }

  throw new Error('No se pudo calcular el vencimiento dentro del calendario laboral.');
}
