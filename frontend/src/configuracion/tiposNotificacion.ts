import {
  ArrowRightLeft,
  CircleAlert,
  CircleCheck,
  FilePlus2,
  Forward,
  MessageCircle,
  TriangleAlert,
  UserRoundCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TipoNotificacion } from '@/tipos/notificaciones';

interface ConfiguracionTipoNotificacion {
  etiqueta: string;
  icono: LucideIcon;
  claseColor: string;
}

export const CONFIGURACION_TIPO_NOTIFICACION: Record<
  TipoNotificacion,
  ConfiguracionTipoNotificacion
> = {
  PETICION_REGISTRADA: {
    etiqueta: 'Petición registrada',
    icono: FilePlus2,
    claseColor: 'text-muted-foreground',
  },
  CAMBIO_ESTADO: {
    etiqueta: 'Cambio de estado',
    icono: ArrowRightLeft,
    claseColor: 'text-muted-foreground',
  },
  NUEVO_COMENTARIO: {
    etiqueta: 'Nuevo comentario',
    icono: MessageCircle,
    claseColor: 'text-muted-foreground',
  },
  ASIGNACION: {
    etiqueta: 'Asignación',
    icono: UserRoundCheck,
    claseColor: 'text-muted-foreground',
  },
  REENVIO_AREA: {
    etiqueta: 'Reenvío de área',
    icono: Forward,
    claseColor: 'text-muted-foreground',
  },
  PETICION_RESUELTA: {
    etiqueta: 'Petición resuelta',
    icono: CircleCheck,
    claseColor: 'text-muted-foreground',
  },
  PROXIMA_A_VENCER: {
    etiqueta: 'Próxima a vencer',
    icono: TriangleAlert,
    claseColor: 'text-foreground',
  },
  VENCIDA: {
    etiqueta: 'Vencida',
    icono: CircleAlert,
    claseColor: 'text-destructive',
  },
};

export const TIPOS_NOTIFICACION = [
  'PETICION_REGISTRADA',
  'CAMBIO_ESTADO',
  'NUEVO_COMENTARIO',
  'ASIGNACION',
  'REENVIO_AREA',
  'PETICION_RESUELTA',
  'PROXIMA_A_VENCER',
  'VENCIDA',
] as const satisfies readonly TipoNotificacion[];
