// RadioGroup de tarjetas de prioridad navegable con teclado y validación accesible.
import type { Ref } from 'react';
import { Label } from '@/componentes/ui/label';
import { RadioGroup, RadioGroupItem } from '@/componentes/ui/radio-group';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import type { PrioridadCatalogo } from '@/tipos/catalogos';
import { obtenerCriterioPrioridad } from '@/configuracion/criteriosPrioridad';
import { formatearDuracion } from '@/utilidades/tiempo';

interface PropiedadesSelectorPrioridad {
  prioridades: PrioridadCatalogo[];
  value: number | null;
  onChange: (prioridadId: number) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  itemRef?: Ref<HTMLButtonElement>;
}

export function SelectorPrioridad({
  prioridades,
  value,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
  itemRef,
}: PropiedadesSelectorPrioridad) {
  return (
    <RadioGroup
      value={value === null ? '' : String(value)}
      onValueChange={(seleccion) => onChange(Number(seleccion))}
      disabled={disabled}
      aria-label="Selecciona la prioridad"
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className="grid gap-3 sm:grid-cols-2"
    >
      {prioridades.map((prioridad, indice) => (
        <Label
          key={prioridad.id}
          htmlFor={`prioridad-${prioridad.id}`}
          className="flex h-full cursor-pointer items-start gap-3 rounded-md border border-border p-4 font-normal transition-colors hover:bg-accent has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
        >
          <RadioGroupItem
            ref={indice === 0 ? itemRef : undefined}
            id={`prioridad-${prioridad.id}`}
            value={String(prioridad.id)}
            className="mt-1"
          />
          <span className="space-y-2">
            <span className="block font-medium">
              <InsigniaPrioridad prioridad={prioridad} />
            </span>
            <span className="block text-sm text-muted-foreground">
              {obtenerCriterioPrioridad(prioridad.nombre)}
            </span>
            <span className="block text-xs text-muted-foreground">
              Tiempo objetivo: {formatearDuracion(prioridad.tiempoObjetivoMinutos)}
            </span>
          </span>
        </Label>
      ))}
    </RadioGroup>
  );
}
