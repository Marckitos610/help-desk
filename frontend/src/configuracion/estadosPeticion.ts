// Catálogo único de estados, etiquetas, descripciones, orden e iconografía de peticiones.
import { Archive, CheckCircle2, CircleDot, Clock3, LoaderCircle, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { entorno } from '@/configuracion/entorno';
import type { EstadoPeticion } from '@/tipos/peticiones';

interface DefinicionEstadoPeticion {
  etiqueta: string;
  descripcion: string;
  orden: number;
  Icono: LucideIcon;
}

export const ESTADOS_PETICION: Record<EstadoPeticion, DefinicionEstadoPeticion> = {
  ABIERTA: {
    etiqueta: 'Abierta',
    descripcion: 'Registrada y pendiente de revisión por el área.',
    orden: 0,
    Icono: CircleDot,
  },
  EN_REVISION: {
    etiqueta: 'En revisión',
    descripcion: 'El área analiza el caso y puede pedir información adicional.',
    orden: 1,
    Icono: Search,
  },
  EN_PROCESO: {
    etiqueta: 'En proceso',
    descripcion: 'Hay un responsable trabajando en la solución.',
    orden: 2,
    Icono: LoaderCircle,
  },
  EN_ESPERA: {
    etiqueta: 'En espera',
    descripcion: 'La atención está detenida por un factor externo.',
    orden: 3,
    Icono: Clock3,
  },
  RESUELTA: {
    etiqueta: 'Resuelta',
    descripcion: 'El área concluyó la atención y notificó la solución.',
    orden: 4,
    Icono: CheckCircle2,
  },
  CERRADA: {
    etiqueta: 'Cerrada',
    descripcion: 'El caso quedó cerrado y en el historial.',
    orden: 5,
    Icono: Archive,
  },
};

export const ORDEN_ESTADOS_PETICION: EstadoPeticion[] = (
  Object.entries(ESTADOS_PETICION) as [EstadoPeticion, DefinicionEstadoPeticion][]
)
  .filter(([estado]) => entorno.usarSimulacion || estado !== 'EN_REVISION')
  .sort(([, primero], [, segundo]) => primero.orden - segundo.orden)
  .map(([estado]) => estado);

export const ESTADOS_SIGUIENTES_PETICION: Record<EstadoPeticion, EstadoPeticion[]> = {
  ABIERTA: ['EN_PROCESO', 'EN_ESPERA', 'RESUELTA'],
  EN_REVISION: ['EN_PROCESO', 'EN_ESPERA'],
  EN_PROCESO: ['EN_ESPERA', 'RESUELTA', 'ABIERTA'],
  EN_ESPERA: ['EN_PROCESO', 'RESUELTA', 'ABIERTA'],
  RESUELTA: ['ABIERTA', 'CERRADA'],
  CERRADA: [],
};
