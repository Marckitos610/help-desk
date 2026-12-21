// Tarjeta responsiva de una petición asignada a la bandeja del área.
import { Link } from 'react-router';
import { AlertCircle, Clock3 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip';
import { AccionesPeticionDiferidas } from '@/componentes/peticiones/AccionesPeticionDiferidas';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import type { PeticionResumen } from '@/tipos/peticiones';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';
import { nombreCortoPersona } from '@/utilidades/usuario';

interface PropiedadesTarjetaPeticionBandeja {
  peticion: PeticionResumen;
  compacta?: boolean;
}

function AlertaVencimientoCompacta({ peticion }: { peticion: PeticionResumen }) {
  if (peticion.estado === 'RESUELTA' || peticion.estado === 'CERRADA') return null;
  // La alerta depende del reloj actual y se recalcula cuando la tarjeta recibe una actualización.
  // eslint-disable-next-line react-hooks/purity -- el indicador debe reflejar vencimientos al renderizar.
  const ahora = Date.now();
  const restante = Date.parse(peticion.fechaVencimiento) - ahora;
  const umbral = peticion.prioridad.tiempoObjetivoMinutos * 60_000 * 0.2;
  if (restante > umbral) return null;
  const vencida = restante < 0;
  const etiqueta = vencida ? 'Petición vencida' : 'Petición próxima a vencer';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span aria-label={etiqueta} className="inline-flex shrink-0">
          {vencida ? (
            <AlertCircle className="size-4 text-destructive" aria-hidden="true" />
          ) : (
            <Clock3 className="size-4 text-advertencia-foreground" aria-hidden="true" />
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
    </Tooltip>
  );
}

export function TarjetaPeticionBandeja({
  peticion,
  compacta = false,
}: PropiedadesTarjetaPeticionBandeja) {
  return (
    <article className="space-y-2.5 rounded-lg border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to={`/peticiones/${peticion.folio}`}
            className="shrink-0 font-mono text-xs font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {peticion.folio}
          </Link>
          <InsigniaPrioridad prioridad={peticion.prioridad} />
        </div>
        <AccionesPeticionDiferidas peticion={peticion} compacto />
      </div>

      <h3 className="line-clamp-2 text-sm font-medium" title={peticion.asunto}>
        {peticion.asunto}
      </h3>

      {compacta ? (
        <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
          {peticion.responsable ? (
            <EnlacePerfil persona={peticion.responsable} className="truncate" />
          ) : (
            <span className="truncate text-muted-foreground">Sin asignar</span>
          )}
          <AlertaVencimientoCompacta peticion={peticion} />
        </div>
      ) : (
        <p
          className="truncate text-xs text-muted-foreground"
          title={peticion.solicitante.nombreCompleto}
        >
          {nombreCortoPersona(peticion.solicitante)} ·{' '}
          {peticion.responsable ? nombreCortoPersona(peticion.responsable) : 'Sin asignar'}
        </p>
      )}
    </article>
  );
}
