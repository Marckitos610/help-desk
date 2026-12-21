// Validaciones de formularios y respuestas API para las cuentas administrativas.
import { z } from 'zod';
import { inicioSesionEsquema } from '@/esquemas/inicioSesionEsquema';
import { rolAdminApiEsquema } from '@/esquemas/rolesAdminEsquema';
import type { RolAdmin } from '@/tipos/catalogos';
import type { UsuarioAdmin } from '@/tipos/usuarios';
import { separarNombreCompleto } from '@/utilidades/usuario';

export const usuarioAdminApiEsquema = z
  .object({
    id: z.number().int().positive(),
    nombreCompleto: z.string(),
    correo: z.string(),
    rol: rolAdminApiEsquema,
    area: z
      .object({
        id: z.number().int().positive(),
        nombre: z.string(),
      })
      .nullable(),
    activo: z.boolean(),
  })
  .superRefine((usuario, contexto) => {
    if (!Object.hasOwn(usuario, 'area')) {
      contexto.addIssue({
        code: 'custom',
        path: ['area'],
        message: 'La respuesta debe incluir el área o null.',
      });
    }
  })
  .transform((usuario): UsuarioAdmin => ({
    nombres: separarNombreCompleto(usuario.nombreCompleto).nombres ?? '',
    apellidoPaterno: separarNombreCompleto(usuario.nombreCompleto).apellidoPaterno ?? '',
    apellidoMaterno: separarNombreCompleto(usuario.nombreCompleto).apellidoMaterno ?? null,
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    rol: usuario.rol,
    area: usuario.area ?? null,
    activo: usuario.activo,
  }));

export const respuestaPaginadaUsuarioAdminApiEsquema = z.object({
  content: z.array(usuarioAdminApiEsquema),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
});

const contrasenaTemporalEsquema = z
  .string()
  .min(12, 'La contraseña debe tener al menos 12 caracteres.')
  .max(128, 'La contraseña no puede superar los 128 caracteres.')
  .regex(/[A-Z]/, 'Incluye al menos una letra mayúscula.')
  .regex(/[a-z]/, 'Incluye al menos una letra minúscula.')
  .regex(/[0-9]/, 'Incluye al menos un número.')
  .regex(/[^A-Za-z0-9]/, 'Incluye al menos un símbolo.');

const baseUsuarioFormularioEsquema = z.object({
  nombreCompleto: z
    .string()
    .trim()
    .min(5, 'Escribe al menos 5 caracteres.')
    .max(120, 'Máximo 120 caracteres.')
    .regex(/^[\p{L}\p{M} .-]+$/u, 'Usa solo letras, espacios, puntos y guiones.'),
  correo: inicioSesionEsquema.shape.usuario,
  rolId: z.number().int().positive('Selecciona un rol válido.'),
  areaId: z.number().int().positive().nullable(),
  password: z.string().optional(),
});

export function crearUsuarioAdminFormularioEsquema(roles: RolAdmin[], incluirContrasena: boolean) {
  return baseUsuarioFormularioEsquema.superRefine((datos, contexto) => {
    const rol = roles.find((elemento) => elemento.id === datos.rolId);
    if (!rol) {
      contexto.addIssue({
        code: 'custom',
        path: ['rolId'],
        message: 'Selecciona un rol válido.',
      });
    } else if (rol.esAreaOperativa && datos.areaId === null) {
      contexto.addIssue({
        code: 'custom',
        path: ['areaId'],
        message: 'El área es obligatoria para este rol.',
      });
    } else if (!rol.esAreaOperativa && datos.areaId !== null) {
      contexto.addIssue({
        code: 'custom',
        path: ['areaId'],
        message: 'Este rol no pertenece a un área.',
      });
    }

    if (incluirContrasena) {
      const resultadoContrasena = contrasenaTemporalEsquema.safeParse(datos.password ?? '');
      if (!resultadoContrasena.success) {
        for (const problema of resultadoContrasena.error.issues) {
          contexto.addIssue({
            code: 'custom',
            path: ['password'],
            message: problema.message,
          });
        }
      }
    }
  });
}
