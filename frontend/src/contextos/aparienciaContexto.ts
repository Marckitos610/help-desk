// Contexto interno que comparte los objetos temporales de apariencia durante la sesión.
import { createContext } from 'react';

export interface Apariencia {
  foto: string | null;
  portada: string;
  actualizarFoto: (archivo: File | null) => Promise<void>;
  actualizarPortada: (valor: string | File) => Promise<void>;
}

export const ContextoApariencia = createContext<Apariencia | null>(null);
