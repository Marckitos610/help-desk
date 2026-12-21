// Esquema de validación con Zod para el formulario de inicio de sesión de empresa.
import { z } from 'zod';
import { DOMINIO_CORREO } from '@/configuracion/constantes';

const PATRON_PARTE_LOCAL = /^[a-z0-9._%+-]{1,64}$/;

export const inicioSesionEsquema = z.object({
  usuario: z
    .string()
    .trim()
    .toLowerCase()
    .transform((valor, contexto) => {
      if (!valor.includes('@')) {
        return valor;
      }

      const partes = valor.split('@');
      if (partes.length !== 2 || partes[1] !== DOMINIO_CORREO) {
        contexto.addIssue({
          code: 'custom',
          message: `Solo se permiten cuentas @${DOMINIO_CORREO}`,
        });
        return z.NEVER;
      }

      return partes[0];
    })
    .pipe(z.string().regex(PATRON_PARTE_LOCAL, 'Ingresa un usuario válido')),
  contrasena: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(128, 'La contraseña no puede superar los 128 caracteres.'),
});

export type DatosInicioSesion = z.infer<typeof inicioSesionEsquema>;

export function construirCorreo(usuario: string): string {
  return `${usuario}@${DOMINIO_CORREO}`;
}
