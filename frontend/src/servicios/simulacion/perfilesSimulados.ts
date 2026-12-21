// Perfiles públicos y descripciones mantenidos en memoria para la simulación.
import { obtenerTokenAcceso } from '@/servicios/almacenTokens';
import { obtenerUsuariosAdministrativosSimulados } from '@/servicios/simulacion/administracionSimulada';
import { obtenerUsuarioAutenticadoSimulado } from '@/servicios/simulacion/autenticacionSimulada';
import { obtenerAparienciaPerfil } from '@/servicios/aparienciaMemoria';
import { nombreCortoPersona } from '@/utilidades/usuario';
import { obtenerPeticionesSimuladasParaBusqueda } from '@/servicios/simulacion/peticionesSimuladas';

const DESCRIPCIONES = new Map<number, string | null>();

export async function actualizarDescripcionPerfilSimulada(datos: { descripcion: string | null }) {
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (!usuario) throw new Error('La sesión simulada no está disponible.');
  DESCRIPCIONES.set(usuario.id, datos.descripcion);
  const actividad = await import('@/servicios/simulacion/actividadSimulada');
  actividad.registrarActividad({
    usuarioId: usuario.id,
    accion: 'USUARIO_EDITADO',
    detalle: 'Actualizó la descripción de su perfil.',
    entidad: 'perfil',
    entidadId: usuario.id,
  });
  return { ...usuario, descripcion: datos.descripcion };
}

export async function obtenerPerfilPublicoSimulado(usuarioId: number) {
  const usuario = obtenerUsuariosAdministrativosSimulados().find(
    (persona) => persona.id === usuarioId,
  );
  if (!usuario) return { estado: 'NO_ENCONTRADO', id: usuarioId };
  if (!usuario.activo) return { estado: 'INACTIVO', id: usuarioId };
  const identidad = {
    id: usuario.id,
    nombres: usuario.nombres,
    apellidoPaterno: usuario.apellidoPaterno,
    apellidoMaterno: usuario.apellidoMaterno ?? null,
    nombreCompleto: usuario.nombreCompleto,
    nombreCorto: nombreCortoPersona(usuario),
    rol: usuario.rol,
    area: usuario.area,
    descripcion: DESCRIPCIONES.get(usuario.id) ?? null,
    ...obtenerAparienciaPerfil(usuario.id),
  };
  const ahora = new Date();
  const peticiones = obtenerPeticionesSimuladasParaBusqueda();
  const peticionesAtendidasEsteMes = peticiones.filter((peticion) => {
    const fechaAtencion = new Date(peticion.fechaActualizacion);
    return (
      peticion.responsable?.id === usuarioId &&
      (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') &&
      fechaAtencion.getFullYear() === ahora.getFullYear() &&
      fechaAtencion.getMonth() === ahora.getMonth()
    );
  }).length;
  return { estado: 'ACTIVO', ...identidad, peticionesAtendidasEsteMes };
}
