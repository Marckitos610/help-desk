// Definición única de roles ficticios compartida por las simulaciones de autenticación y administración.
import type { NombreRol, Rol } from '@/tipos/autenticacion';
import type { RolAdmin } from '@/tipos/catalogos';

// Pendiente de confirmar con backend: los permisos reales los calcula el servidor.
export const ROLES_SIMULADOS: RolAdmin[] = [
  {
    id: 1,
    nombre: 'ADMIN',
    descripcion: 'Administra usuarios, catálogos y configuración.',
    areaId: null,
    esAreaOperativa: false,
    alcanceGlobal: true,
  },
  {
    id: 2,
    nombre: 'SUPERVISOR',
    descripcion: 'Consulta solicitudes e indicadores de todas las áreas.',
    areaId: null,
    esAreaOperativa: false,
    alcanceGlobal: true,
  },
  {
    id: 3,
    nombre: 'AGENTE',
    descripcion: 'Atiende solicitudes asignadas a su área.',
    areaId: 1,
    esAreaOperativa: true,
    alcanceGlobal: false,
  },
  {
    id: 4,
    nombre: 'SOLICITANTE',
    descripcion: 'Registra solicitudes y consulta su seguimiento.',
    areaId: null,
    esAreaOperativa: false,
    alcanceGlobal: false,
  },
];

export function obtenerRolSimulado(nombre: NombreRol): Rol {
  const rol = ROLES_SIMULADOS.find((elemento) => elemento.nombre === nombre);
  if (!rol) {
    throw new Error(`No existe la definición simulada para el rol ${nombre}.`);
  }
  return rol;
}

export async function actualizarRolSimulado(
  id: number,
  solicitud: { descripcion: string },
): Promise<RolAdmin> {
  const rol = ROLES_SIMULADOS.find((elemento) => elemento.id === id);
  if (!rol) throw new Error('No se encontró el rol solicitado.');
  const descripcion = solicitud.descripcion.trim();
  const actualizado = { ...rol, descripcion };
  const indice = ROLES_SIMULADOS.findIndex((elemento) => elemento.id === id);
  ROLES_SIMULADOS[indice] = actualizado;
  const { obtenerTokenAcceso } = await import('@/servicios/almacenTokens');
  const { obtenerUsuarioAutenticadoSimulado } =
    await import('@/servicios/simulacion/autenticacionSimulada');
  const usuario = obtenerUsuarioAutenticadoSimulado(obtenerTokenAcceso());
  if (usuario) {
    const actividad = await import('@/servicios/simulacion/actividadSimulada');
    actividad.registrarActividad({
      usuarioId: usuario.id,
      accion: 'CATALOGO_EDITADO',
      detalle: `Actualizó la descripción del rol ${rol.nombre}.`,
      entidad: 'rol',
      entidadId: id,
    });
  }
  return { ...actualizado };
}
