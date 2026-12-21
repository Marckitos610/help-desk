// Indica el tiempo restante, la proximidad al vencimiento y el plazo exacto.
import { useEffect, useState } from 'react';
import { AlertCircle, Clock3 } from 'lucide-react';
import type { EstadoPeticion } from '@/tipos/peticiones';

interface PropiedadesIndicadorVencimiento {
  fechaCreacion: string;
  fechaVencimiento?: string | null;
  estado: EstadoPeticion;
  tiempoObjetivoMinutos: number;
  mostrarSinVencimiento?: boolean;
}

function esMismoDia(primera: Date, segunda: Date): boolean {
  return (
    primera.getFullYear() === segunda.getFullYear() &&
    primera.getMonth() === segunda.getMonth() &&
    primera.getDate() === segunda.getDate()
  );
}

function formatearPlural(cantidad: number, singular: string, plural: string): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}

export function IndicadorVencimiento({
  fechaCreacion,
  fechaVencimiento,
  estado,
  tiempoObjetivoMinutos,
  mostrarSinVencimiento = true,
}: PropiedadesIndicadorVencimiento) {
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    let intervalo: number | undefined;
    const inicializador = window.setTimeout(() => {
      setAhora(Date.now());
      intervalo = window.setInterval(() => setAhora(Date.now()), 60_000);
    }, 0);
    return () => {
      window.clearTimeout(inicializador);
      if (intervalo !== undefined) {
        window.clearInterval(intervalo);
      }
    };
  }, []);

  const vencimiento = fechaVencimiento ? Date.parse(fechaVencimiento) : Number.NaN;
  const sinVencimiento =
    estado === 'RESUELTA' || estado === 'CERRADA' || !fechaVencimiento || Number.isNaN(vencimiento);

  if (sinVencimiento) {
    if (!mostrarSinVencimiento) {
      return null;
    }
    return (
      <span
        className="whitespace-nowrap text-xs text-muted-foreground"
        title="Sin vencimiento"
        aria-label="Sin vencimiento"
      >
        —
      </span>
    );
  }

  if (ahora === null) {
    return null;
  }

  const restanteMs = vencimiento - ahora;
  const duracionTotalMs = tiempoObjetivoMinutos * 60_000;
  const quedaPoco =
    restanteMs > 0 && restanteMs <= duracionTotalMs * 0.2 && Date.parse(fechaCreacion) < ahora;
  const fechaExacta = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(vencimiento));

  if (restanteMs < 0) {
    const absSegundos = Math.abs(restanteMs) / 1000;
    let compacto: string;
    let detalle: string;

    if (absSegundos >= 86_400) {
      const dias = Math.max(1, Math.floor(absSegundos / 86_400));
      compacto = `Vencida · ${dias} d`;
      detalle = `Vencida hace ${formatearPlural(dias, 'día', 'días')} (${fechaExacta})`;
    } else if (absSegundos >= 3600) {
      const horas = Math.max(1, Math.floor(absSegundos / 3600));
      compacto = `Vencida · ${horas} h`;
      detalle = `Vencida hace ${formatearPlural(horas, 'hora', 'horas')} (${fechaExacta})`;
    } else {
      const minutos = Math.max(1, Math.ceil(absSegundos / 60));
      compacto = `Vencida · ${minutos} min`;
      detalle = `Vencida hace ${formatearPlural(minutos, 'minuto', 'minutos')} (${fechaExacta})`;
    }

    return (
      <span
        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-destructive"
        title={detalle}
        aria-label={detalle}
      >
        <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
        {compacto}
      </span>
    );
  }

  const venceHoy = esMismoDia(new Date(vencimiento), new Date(ahora));
  if (venceHoy) {
    const detalle = `Vence hoy (${fechaExacta})`;
    return (
      <span
        className={
          quedaPoco
            ? 'inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-advertencia/10 px-1.5 py-0.5 text-xs font-medium text-advertencia-foreground'
            : 'whitespace-nowrap text-xs font-medium text-advertencia-foreground'
        }
        title={detalle}
        aria-label={detalle}
      >
        {quedaPoco ? <Clock3 className="size-3.5 shrink-0" aria-hidden="true" /> : null}
        Vence hoy
      </span>
    );
  }

  let compacto: string;
  let detalle: string;
  if (restanteMs < 86_400_000) {
    const horas = Math.max(1, Math.ceil(restanteMs / 3_600_000));
    compacto = `Vence en ${horas} h`;
    detalle = `Vence en ${formatearPlural(horas, 'hora', 'horas')} (${fechaExacta})`;
  } else {
    const dias = Math.max(1, Math.round(restanteMs / 86_400_000));
    compacto = `Vence en ${dias} d`;
    detalle = `Vence en ${formatearPlural(dias, 'día', 'días')} (${fechaExacta})`;
  }

  if (quedaPoco) {
    return (
      <span
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-advertencia/10 px-1.5 py-0.5 text-xs font-medium text-advertencia-foreground"
        title={detalle}
        aria-label={detalle}
      >
        <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
        {compacto}
      </span>
    );
  }

  return (
    <span
      className="whitespace-nowrap text-xs text-muted-foreground"
      title={detalle}
      aria-label={detalle}
    >
      {compacto}
    </span>
  );
}
