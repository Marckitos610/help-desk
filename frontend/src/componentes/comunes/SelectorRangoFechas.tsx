// Selector de periodos accesible con atajos de fechas y comportamiento adaptable.
import { useState } from 'react';
import { endOfMonth, format, startOfMonth, subDays, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Calendar } from '@/componentes/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/componentes/ui/popover';
import { useEsMovil } from '@/hooks/useEsMovil';

interface PropiedadesSelectorRangoFechas {
  value: DateRange;
  onChange: (rango: DateRange) => void;
  id: string;
}

function formatearRango(rango: DateRange): string | undefined {
  if (!rango.from) {
    return undefined;
  }
  if (!rango.to) {
    return format(rango.from, 'd MMM yyyy', { locale: es });
  }
  const mismoMes = rango.from.getMonth() === rango.to.getMonth();
  const mismoAnio = rango.from.getFullYear() === rango.to.getFullYear();
  if (mismoMes && mismoAnio) {
    return `${format(rango.from, 'd')} – ${format(rango.to, 'd MMM yyyy', { locale: es })}`;
  }
  if (mismoAnio) {
    return `${format(rango.from, 'd MMM', { locale: es })} – ${format(rango.to, 'd MMM yyyy', { locale: es })}`;
  }
  return `${format(rango.from, 'd MMM yyyy', { locale: es })} – ${format(rango.to, 'd MMM yyyy', { locale: es })}`;
}

export function SelectorRangoFechas({ value, onChange, id }: PropiedadesSelectorRangoFechas) {
  const esMovil = useEsMovil();
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState<DateRange>(value);
  const hoy = new Date();
  const etiqueta = formatearRango(value);

  function seleccionarAtajo(tipo: 'hoy' | 'siete' | 'mes' | 'anterior' | 'tres' | 'anio'): void {
    const ahora = new Date();
    const rangos: Record<typeof tipo, DateRange> = {
      hoy: { from: ahora, to: ahora },
      siete: { from: subDays(ahora, 6), to: ahora },
      mes: { from: startOfMonth(ahora), to: ahora },
      anterior: {
        from: startOfMonth(subMonths(ahora, 1)),
        to: endOfMonth(subMonths(ahora, 1)),
      },
      tres: { from: startOfMonth(subMonths(ahora, 2)), to: ahora },
      anio: { from: new Date(ahora.getFullYear(), 0, 1), to: ahora },
    };
    setBorrador(rangos[tipo]);
  }

  function aplicar(): void {
    if (!borrador.from || !borrador.to) {
      return;
    }
    onChange({ from: borrador.from, to: borrador.to });
    setAbierto(false);
  }

  return (
    <Popover
      open={abierto}
      onOpenChange={(siguiente) => {
        setAbierto(siguiente);
        if (siguiente) {
          setBorrador(value);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="h-9 w-full justify-start text-left font-normal"
        >
          <CalendarDays aria-hidden="true" />
          <span className={etiqueta ? '' : 'text-muted-foreground'}>
            {etiqueta ?? 'Selecciona un periodo'}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        className="z-50 w-auto max-w-[calc(100vw-1rem)] bg-popover p-3"
      >
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => seleccionarAtajo('hoy')}>
            Hoy
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seleccionarAtajo('siete')}
          >
            Últimos 7 días
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => seleccionarAtajo('mes')}>
            Este mes
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seleccionarAtajo('anterior')}
          >
            Mes anterior
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seleccionarAtajo('tres')}
          >
            Últimos 3 meses
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seleccionarAtajo('anio')}
          >
            Este año
          </Button>
        </div>
        <Calendar
          mode="range"
          selected={borrador}
          onSelect={(rango) => setBorrador(rango ?? { from: undefined, to: undefined })}
          numberOfMonths={esMovil ? 1 : 2}
          disabled={{ after: hoy }}
          captionLayout="dropdown"
        />
        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!borrador.from || !borrador.to}
            onClick={() => {
              const vacio = { from: undefined, to: undefined };
              setBorrador(vacio);
              onChange(vacio);
              setAbierto(false);
            }}
          >
            Limpiar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!borrador.from || !borrador.to}
            onClick={aplicar}
          >
            Aplicar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
