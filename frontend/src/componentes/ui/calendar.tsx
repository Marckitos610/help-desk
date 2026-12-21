// Calendario temático accesible basado en react-day-picker 9.
import { DayPicker, type DayPickerProps, type DropdownProps, useDayPicker } from 'react-day-picker';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/componentes/ui/select';
import { cn } from '@/utilidades/cn';

const clasesCalendario: NonNullable<DayPickerProps['classNames']> = {
  root: 'p-3',
  months: 'flex flex-col gap-4 sm:flex-row',
  month: 'grid grid-cols-[36px_minmax(0,1fr)_36px] gap-y-2',
  month_caption: 'flex h-9 min-w-0 items-center justify-center',
  caption_label: 'text-sm font-medium capitalize',
  nav: 'flex h-9 items-center justify-between',
  button_previous:
    'inline-flex size-9 items-center justify-center rounded-md text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  button_next:
    'inline-flex size-9 items-center justify-center rounded-md text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  dropdowns: 'flex h-9 min-w-0 items-center justify-center gap-1',
  dropdown_root: 'relative inline-flex min-w-0 items-center',
  dropdown: 'h-8',
  month_grid: 'col-span-3 w-full border-collapse',
  weekdays: 'col-span-3 flex',
  weekday:
    'flex size-9 items-center justify-center rounded-md text-xs font-medium text-muted-foreground',
  week: 'mt-1 flex w-full',
  day: 'relative size-9 p-0 text-center text-sm',
  day_button:
    'inline-flex size-9 items-center justify-center rounded-md font-normal text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  selected: 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
  today: 'border border-ring',
  outside: 'text-muted-foreground opacity-50',
  disabled: 'pointer-events-none text-muted-foreground opacity-50',
  range_start: 'rounded-l-md bg-primary text-primary-foreground',
  range_middle: 'rounded-none bg-accent text-accent-foreground',
  range_end: 'rounded-r-md bg-primary text-primary-foreground',
  hidden: 'invisible',
};

type PropiedadesCalendario = DayPickerProps & {
  className?: string;
};

function SelectorMesCalendario(props: DropdownProps) {
  const { months, goToMonth } = useDayPicker();
  const mesSeleccionado = Number(props.value);
  const fechaMes =
    months.find((mes) => mes.date.getMonth() === mesSeleccionado)?.date ?? months[0]?.date;

  if (!fechaMes) {
    return null;
  }

  return (
    <Select
      value={String(props.value ?? '')}
      disabled={props.disabled}
      onValueChange={(valor) => goToMonth(new Date(fechaMes.getFullYear(), Number(valor), 1))}
    >
      <SelectTrigger
        id={props.id}
        aria-label={props['aria-label']}
        className={cn('h-8 w-[8.25rem] border-input bg-background px-2 text-sm', props.className)}
      />
      <SelectContent>
        {(props.options ?? []).map((opcion) => (
          <SelectItem key={opcion.value} value={String(opcion.value)} disabled={opcion.disabled}>
            {opcion.label.toLocaleLowerCase('es-MX')}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SelectorAnioCalendario(props: DropdownProps) {
  const { months, goToMonth } = useDayPicker();
  const anioSeleccionado = Number(props.value);
  const fechaMes =
    months.find((mes) => mes.date.getFullYear() === anioSeleccionado)?.date ?? months[0]?.date;

  if (!fechaMes) {
    return null;
  }

  return (
    <Select
      value={String(props.value ?? '')}
      disabled={props.disabled}
      onValueChange={(valor) => goToMonth(new Date(Number(valor), fechaMes.getMonth(), 1))}
    >
      <SelectTrigger
        id={props.id}
        aria-label={props['aria-label']}
        className={cn('h-8 w-[5.5rem] border-input bg-background px-2 text-sm', props.className)}
      />
      <SelectContent>
        {(props.options ?? []).map((opcion) => (
          <SelectItem key={opcion.value} value={String(opcion.value)} disabled={opcion.disabled}>
            {opcion.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Calendar({
  className,
  labels,
  components,
  classNames,
  formatters,
  captionLayout,
  startMonth,
  endMonth,
  ...propiedades
}: PropiedadesCalendario) {
  const usaSelectores = captionLayout?.startsWith('dropdown') ?? false;
  const diasSemana = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'];
  const hoy = new Date();

  return (
    <DayPicker
      {...propiedades}
      captionLayout={captionLayout ?? 'dropdown'}
      startMonth={startMonth ?? new Date(2024, 0)}
      endMonth={endMonth ?? new Date(hoy.getFullYear(), hoy.getMonth())}
      navLayout="around"
      locale={es}
      weekStartsOn={1}
      showOutsideDays
      labels={{
        ...labels,
        labelPrevious: () => 'Mes anterior',
        labelNext: () => 'Mes siguiente',
      }}
      formatters={{
        ...formatters,
        formatWeekdayName: (fecha) => diasSemana[fecha.getDay()] ?? '',
      }}
      components={{
        ...components,
        Chevron: ({ orientation, className: claseIcono }) =>
          orientation === 'left' ? (
            <ChevronLeft className={cn('size-4', claseIcono)} aria-hidden="true" />
          ) : (
            <ChevronRight className={cn('size-4', claseIcono)} aria-hidden="true" />
          ),
        MonthsDropdown: SelectorMesCalendario,
        YearsDropdown: SelectorAnioCalendario,
      }}
      classNames={{
        ...clasesCalendario,
        ...classNames,
        caption_label: usaSelectores
          ? cn('hidden', classNames?.caption_label)
          : cn(clasesCalendario.caption_label, classNames?.caption_label),
      }}
      className={cn('text-foreground', className)}
    />
  );
}
