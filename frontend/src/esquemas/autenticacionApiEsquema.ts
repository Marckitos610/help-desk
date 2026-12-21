// Validación en tiempo de ejecución de las respuestas de autenticación de la API v1.
import { z } from 'zod';
import type { RespuestaAutenticacionApi, Usuario } from '@/tipos/autenticacion';
import { esRolAlcanceGlobal, NOMBRES_ROL } from '@/utilidades/roles';
import { separarNombreCompleto } from '@/utilidades/usuario';

const nombreRolEsquema = z.enum(NOMBRES_ROL);

const usuarioBaseApiEsquema = z.object({
  id: z.number(),
  nombreCompleto: z.string(),
  correo: z.string(),
  descripcion: z
    .string()
    .max(160)
    .refine((valor) => valor === valor.trim(), 'No uses espacios al inicio o al final.')
    .refine((valor) => !/[\r\n]/.test(valor), 'La descripción debe ser una sola línea.')
    .nullable()
    .optional(),
  rol: z.object({
    id: z.number(),
    nombre: nombreRolEsquema,
    esAreaOperativa: z.boolean(),
  }),
  area: z
    .object({
      id: z.number(),
      nombre: z.string(),
    })
    .nullable(),
});

export const usuarioApiEsquema = usuarioBaseApiEsquema.transform((usuario): Usuario => ({
  nombres: separarNombreCompleto(usuario.nombreCompleto).nombres ?? '',
  apellidoPaterno: separarNombreCompleto(usuario.nombreCompleto).apellidoPaterno ?? '',
  apellidoMaterno: separarNombreCompleto(usuario.nombreCompleto).apellidoMaterno ?? null,
  id: usuario.id,
  nombreCompleto: usuario.nombreCompleto,
  correo: usuario.correo,
  descripcion: usuario.descripcion ?? null,
  rol: {
    ...usuario.rol,
    alcanceGlobal: esRolAlcanceGlobal(usuario.rol.nombre),
  },
  area: usuario.area ?? null,
}));

const respuestaAutenticacionBaseApiEsquema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number(),
  usuario: usuarioApiEsquema,
});

export const respuestaAutenticacionApiEsquema = respuestaAutenticacionBaseApiEsquema.transform(
  (respuesta): RespuestaAutenticacionApi => ({
    accessToken: respuesta.accessToken,
    refreshToken: respuesta.refreshToken,
    tokenType: respuesta.tokenType,
    expiresIn: respuesta.expiresIn,
    usuario: respuesta.usuario,
  }),
);
