// Tipos de dominio y de transporte para la autenticación.
export type NombreRol =
  | 'ADMIN'
  | 'SUPERVISOR'
  | 'AGENTE'
  | 'SOLICITANTE';

export interface Rol {
  id: number;
  nombre: NombreRol;
  esAreaOperativa: boolean;
  alcanceGlobal: boolean;
}

export interface AreaResumen {
  id: number;
  nombre: string;
}

// Pendiente de confirmar con backend: enviar los tres campos por separado.
export interface Usuario {
  id: number;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
  correo: string;
  descripcion?: string | null;
  rol: Rol;
  area: AreaResumen | null;
}

export interface PerfilPublicoUsuario {
  estado: 'ACTIVO' | 'INACTIVO' | 'NO_ENCONTRADO';
  id: number;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string | null;
  nombreCompleto?: string;
  nombreCorto?: string;
  rol?: Rol;
  area?: AreaResumen | null;
  descripcion?: string | null;
  foto?: string | null;
  portada?: string;
  peticionesAtendidasEsteMes?: number;
}

export interface CredencialesInicioSesion {
  correo: string;
  contrasena: string;
}

// Los tipos con sufijo "Api" reflejan literalmente el contrato.
export interface SolicitudInicioSesionApi {
  correo: string;
  password: string;
}

export interface RespuestaAutenticacionApi {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  usuario: Usuario;
}

export type EstadoAutenticacion = 'verificando' | 'autenticado' | 'anonimo';
