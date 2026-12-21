// Selector de fecha accesible con calendario y colores del tema de empresa.
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Calendar } from '@/componentes/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/componentes/ui/popover';
import { cn } from '@/utilidades/cn';

interface PropiedadesSelectorFecha {
  value: Date | undefined;
  onChange: (fecha: Date | undefined) => void;
  placeholder: string;
  deshabilitarAntesDe?: Date;
  deshabilitarDespuesDe?: Date;
  disabled?: boolean;
  permitirFuturo?: boolean;
  id: string;
}

export function SelectorFecha({
  value,
  onChange,
  placeholder,
  deshabilitarAntesDe,
  deshabilitarDespuesDe,
  disabled = false,
  permitirFuturo = false,
  id,
}: PropiedadesSelectorFecha) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limiteSuperior = permitirFuturo
    ? deshabilitarDespuesDe
    : deshabilitarDespuesDe && deshabilitarDespuesDe < hoy
      ? deshabilitarDespuesDe
      : hoy;
  const limiteInferior = deshabilitarAntesDe
    ? new Date(
        deshabilitarAntesDe.getFullYear(),
        deshabilitarAntesDe.getMonth(),
        deshabilitarAntesDe.getDate(),
      )
    : undefined;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'h-9 w-full justify-start text-left font-normal',
            !value && 'text-muted-foreground',
          )}
        >
          <CalendarDays aria-hidden="true" />
          {value ? format(value, "d 'de' MMMM 'de' yyyy", { locale: es }) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={8} className="z-50 w-auto bg-popover p-0">
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          disabled={[
            ...(limiteSuperior ? [{ after: limiteSuperior }] : []),
            ...(limiteInferior ? [{ before: limiteInferior }] : []),
          ]}
          captionLayout="dropdown"
        />
        <div className="border-t border-border p-2 text-right">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!value}
            onClick={() => onChange(undefined)}
          >
            Limpiar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
