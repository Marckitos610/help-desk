// Cliente compartido de React Query con reintentos limitados a fallos recuperables.
import axios from 'axios';
import { QueryClient } from '@tanstack/react-query';

function obtenerEstado(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : undefined;
  }
  return undefined;
}

export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (intentos, error) => {
        const estado = obtenerEstado(error);
        if (estado !== undefined && estado >= 400 && estado < 500) {
          return false;
        }
        if (estado !== undefined) {
          return estado >= 500 && intentos < 1;
        }
        return axios.isAxiosError(error) && !error.response && intentos < 1;
      },
    },
  },
});
