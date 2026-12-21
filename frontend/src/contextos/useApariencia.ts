// Accede a la apariencia efímera que comparte el perfil y el menú de cuenta.
import { useContext } from 'react';
import { ContextoApariencia } from '@/contextos/aparienciaContexto';

export function useApariencia() {
  const contexto = useContext(ContextoApariencia);
  if (!contexto) throw new Error('La apariencia requiere ProveedorApariencia.');
  return contexto;
}
