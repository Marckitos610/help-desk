// Hook personalizado para consumir el contexto de autenticación de forma segura.
import { useContext } from 'react';
import {
  ContextoAutenticacion,
  type ValorContextoAutenticacion,
} from '@/contextos/contextoAutenticacionInstancia';

export function useAutenticacion(): ValorContextoAutenticacion {
  const contexto = useContext(ContextoAutenticacion);
  if (!contexto) {
    throw new Error('useAutenticacion debe utilizarse dentro de ProveedorAutenticacion.');
  }
  return contexto;
}
