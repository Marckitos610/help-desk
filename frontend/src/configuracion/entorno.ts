// Validación y exposición tipada de las variables de entorno del cliente.
import { z } from 'zod';

const esquemaEntorno = z.object({
  VITE_URL_API: z.string().trim().min(1, 'La variable VITE_URL_API es obligatoria.'),
  VITE_USAR_SIMULACION: z.enum(['true', 'false'], {
    error: 'La variable VITE_USAR_SIMULACION debe ser "true" o "false".',
  }),
});

const resultadoEntorno = esquemaEntorno.safeParse({
  VITE_URL_API: import.meta.env.VITE_URL_API,
  VITE_USAR_SIMULACION: import.meta.env.VITE_USAR_SIMULACION,
});

if (!resultadoEntorno.success) {
  const detalles = resultadoEntorno.error.issues
    .map((problema) => `${problema.path.join('.')}: ${problema.message}`)
    .join('; ');
  throw new Error(`Error en la configuración de variables de entorno: ${detalles}`);
}

export interface ConfiguracionEntorno {
  readonly urlApi: string;
  readonly usarSimulacion: boolean;
}

export const entorno: ConfiguracionEntorno = {
  urlApi: resultadoEntorno.data.VITE_URL_API,
  usarSimulacion: resultadoEntorno.data.VITE_USAR_SIMULACION === 'true',
};
