// Presenta movimientos en orden cronológico con etiquetas e iconos comprensibles.
import {
  Archive,
  ArrowLeftRight,
  ArrowRightLeft,
  CheckCircle2,
  CirclePlus,
  ClipboardCheck,
  FilePlus2,
  MessageSquareText,
  RefreshCcw,
  Repeat2,
  UserRound,
  UserRoundPlus,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { MovimientoBitacora, TipoMovimientoBitacora } from '@/tipos/peticiones';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';

const MOVIMIENTOS: Record<TipoMovimientoBitacora, { etiqueta: string; Icono: LucideIcon }> = {
  CREACION: { etiqueta: 'Petición registrada', Icono: CirclePlus },
  CAMBIO_ESTADO: { etiqueta: 'Cambio de estado', Icono: RefreshCcw },
  ASIGNACION: { etiqueta: 'Asignación', Icono: UserRoundPlus },
  REASIGNACION: { etiqueta: 'Reasignación', Icono: ArrowLeftRight },
  REENVIO_AREA: { etiqueta: 'Reenvío a otra área', Icono: ArrowRightLeft },
  CAMBIO_PRIORIDAD: { etiqueta: 'Cambio de prioridad', Icono: Wrench },
  COMENTARIO: { etiqueta: 'Comentario', Icono: MessageSquareText },
  ADJUNTO: { etiqueta: 'Archivo adjunto', Icono: FilePlus2 },
  REAPERTURA: { etiqueta: 'Petición reabierta', Icono: Repeat2 },
  CONFIRMACION: { etiqueta: 'Solución confirmada', Icono: CheckCircle2 },
  EVALUACION: { etiqueta: 'Evaluación recibida', Icono: ClipboardCheck },
  CIERRE_AUTOMATICO: { etiqueta: 'Cierre automático', Icono: Archive },
};

interface PropiedadesLineaTiempoBitacora {
  movimientos: MovimientoBitacora[];
}

function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export function LineaTiempoBitacora({ movimientos }: PropiedadesLineaTiempoBitacora) {
  if (movimientos.length === 0) {
    return <p className="text-sm text-muted-foreground">Aún no hay movimientos registrados.</p>;
  }

  return (
    <ol className="space-y-5">
      {movimientos.map((movimiento) => {
        const { etiqueta, Icono } = MOVIMIENTOS[movimiento.tipo];
        return (
          <li key={movimiento.id} className="relative flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background">
              <Icono className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium">{etiqueta}</p>
              <p className="text-sm text-muted-foreground">{movimiento.detalle}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <UserRound className="size-3" aria-hidden="true" />
                <EnlacePerfil persona={movimiento.usuario} className="text-xs" />
              </p>
              <time className="block text-xs text-muted-foreground" dateTime={movimiento.fecha}>
                {formatearFecha(movimiento.fecha)}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
