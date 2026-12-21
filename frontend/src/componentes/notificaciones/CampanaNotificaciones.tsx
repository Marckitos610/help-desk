// Campana y acceso adaptable al panel de notificaciones.
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/componentes/ui/popover';
import { Sheet, SheetContent, SheetTrigger } from '@/componentes/ui/sheet';
import { PanelNotificaciones } from '@/componentes/notificaciones/PanelNotificaciones';
import { useConteoNotificaciones } from '@/ganchos/notificaciones/useConteoNotificaciones';
import { useEsMovil } from '@/hooks/useEsMovil';

export function CampanaNotificaciones() {
  const esMovil = useEsMovil();
  const [abierto, setAbierto] = useState(false);
  const consultaConteo = useConteoNotificaciones();
  const conteo = consultaConteo.data ?? 0;
  const etiqueta = conteo > 0 ? `Notificaciones, ${conteo} sin leer` : 'Notificaciones';
  const cantidadVisible = conteo > 99 ? '99+' : String(conteo);

  const boton = (
    <Button type="button" variant="ghost" size="icon" aria-label={etiqueta} className="relative">
      <Bell aria-hidden="true" />
      {conteo > 0 ? (
        <span
          className="absolute -right-1 -top-1 min-w-5 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-5 text-primary-foreground"
          aria-hidden="true"
        >
          {cantidadVisible}
        </span>
      ) : null}
    </Button>
  );

  return (
    <>
      {esMovil ? (
        <Sheet open={abierto} onOpenChange={setAbierto}>
          <SheetTrigger asChild>{boton}</SheetTrigger>
          <SheetContent
            side="right"
            aria-labelledby="titulo-panel-notificaciones"
            className="flex h-dvh w-full max-w-none flex-col overflow-hidden bg-popover p-0 text-popover-foreground sm:max-w-none"
          >
            <PanelNotificaciones conteo={conteo} alCerrar={() => setAbierto(false)} enSheet />
          </SheetContent>
        </Sheet>
      ) : (
        <Popover modal open={abierto} onOpenChange={setAbierto}>
          <PopoverTrigger asChild>{boton}</PopoverTrigger>
          <PopoverContent
            align="end"
            aria-labelledby="titulo-panel-notificaciones"
            className="flex h-[min(560px,calc(100dvh-6rem))] max-h-[min(560px,calc(100dvh-6rem))] w-[380px] max-w-[calc(100vw-1rem)] flex-col overflow-hidden border bg-popover p-0 text-popover-foreground shadow-lg"
          >
            <PanelNotificaciones conteo={conteo} alCerrar={() => setAbierto(false)} />
          </PopoverContent>
        </Popover>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {consultaConteo.mensajeAnuncio}
      </span>
    </>
  );
}
