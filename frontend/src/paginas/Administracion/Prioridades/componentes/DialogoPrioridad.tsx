// Formulario modal para editar el tiempo, el color y el estado de una prioridad.
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/componentes/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { Switch } from '@/componentes/ui/switch';
import { prioridadEsquema } from '@/esquemas/prioridadEsquema';
import { useActualizarPrioridad } from '@/ganchos/administracion/useActualizarPrioridad';
import { normalizarError } from '@/servicios/clienteHttp';
import type { PrioridadAdmin, SolicitudPrioridadApi } from '@/tipos/catalogos';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';
import { formatearDuracion } from '@/utilidades/tiempo';

interface PropiedadesDialogoPrioridad {
  open: boolean;
  prioridad: PrioridadAdmin | null;
  onOpenChange: (open: boolean) => void;
}

export function DialogoPrioridad({ open, prioridad, onOpenChange }: PropiedadesDialogoPrioridad) {
  const [mensajeServidor, setMensajeServidor] = useState('');
  const actualizarPrioridad = useActualizarPrioridad();
  const formulario = useForm<SolicitudPrioridadApi>({
    resolver: zodResolver(prioridadEsquema),
    defaultValues: {
      nombre: '',
      tiempoObjetivoMinutos: 15,
      colorHex: '',
      activo: true,
    },
  });
  const colorHex =
    useWatch({ control: formulario.control, name: 'colorHex' }) ?? prioridad?.colorHex ?? '';
  const activo = useWatch({ control: formulario.control, name: 'activo' });
  const tiempoObjetivo = useWatch({
    control: formulario.control,
    name: 'tiempoObjetivoMinutos',
  });
  const enviando = actualizarPrioridad.isPending;

  useEffect(() => {
    if (open && prioridad) {
      formulario.reset({
        nombre: prioridad.nombre,
        tiempoObjetivoMinutos: prioridad.tiempoObjetivoMinutos,
        colorHex: prioridad.colorHex,
        activo: prioridad.activo,
      });
    }
  }, [formulario, open, prioridad]);

  function manejarCambioApertura(abierto: boolean): void {
    if (!abierto) {
      setMensajeServidor('');
    }
    onOpenChange(abierto);
  }

  async function guardar(solicitud: SolicitudPrioridadApi): Promise<void> {
    if (!prioridad) {
      return;
    }
    setMensajeServidor('');
    try {
      await actualizarPrioridad.mutateAsync({ id: prioridad.id, solicitud });
      toast.success('Prioridad actualizada');
      manejarCambioApertura(false);
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      setMensajeServidor(resultado.mensaje);
    }
  }

  const errorNombre = formulario.formState.errors.nombre?.message;
  const errorTiempo = formulario.formState.errors.tiempoObjetivoMinutos?.message;
  const errorColor = formulario.formState.errors.colorHex?.message;

  if (!prioridad) {
    return null;
  }

  function cambiarColor(color: string): void {
    formulario.setValue('colorHex', color, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <Dialog open={open} onOpenChange={manejarCambioApertura}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar prioridad</DialogTitle>
          <DialogDescription>Actualiza los datos de atención de esta prioridad.</DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={formulario.handleSubmit(guardar)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="prioridad-nombre">Nombre</Label>
            <Input
              id="prioridad-nombre"
              maxLength={40}
              aria-invalid={Boolean(errorNombre)}
              aria-describedby={errorNombre ? 'prioridad-nombre-error' : undefined}
              {...formulario.register('nombre')}
            />
            {errorNombre ? (
              <p id="prioridad-nombre-error" className="text-sm text-destructive">
                {errorNombre}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="prioridad-tiempo">Tiempo objetivo en minutos</Label>
            <Input
              id="prioridad-tiempo"
              type="number"
              min={15}
              max={43200}
              step={1}
              aria-invalid={Boolean(errorTiempo)}
              aria-describedby={
                errorTiempo
                  ? 'prioridad-tiempo-error prioridad-tiempo-vista'
                  : 'prioridad-tiempo-vista'
              }
              {...formulario.register('tiempoObjetivoMinutos', { valueAsNumber: true })}
            />
            <p id="prioridad-tiempo-vista" className="text-xs text-muted-foreground">
              Vista previa:{' '}
              {Number.isFinite(tiempoObjetivo) ? formatearDuracion(tiempoObjetivo) : '—'}
            </p>
            {errorTiempo ? (
              <p id="prioridad-tiempo-error" className="text-sm text-destructive">
                {errorTiempo}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="prioridad-selector-color">Color</Label>
            <div className="flex items-center gap-3">
              <input
                id="prioridad-selector-color"
                type="color"
                className="h-10 w-14 cursor-pointer rounded-md border border-input bg-background p-1"
                aria-label="Selector de color de prioridad"
                aria-invalid={Boolean(errorColor)}
                aria-describedby={errorColor ? 'prioridad-color-error' : undefined}
                value={colorHex || prioridad.colorHex}
                onChange={(evento) => cambiarColor(evento.target.value)}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor="prioridad-color-hex" className="sr-only">
                  Color hexadecimal
                </Label>
                <Input
                  {...formulario.register('colorHex')}
                  id="prioridad-color-hex"
                  aria-label="Código de color hexadecimal"
                  aria-invalid={Boolean(errorColor)}
                  aria-describedby={errorColor ? 'prioridad-color-error' : undefined}
                  value={colorHex}
                  onChange={(evento) => cambiarColor(evento.target.value)}
                />
              </div>
            </div>
            {errorColor ? (
              <p id="prioridad-color-error" className="text-sm text-destructive">
                {errorColor}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="prioridad-activa"
              checked={activo ?? prioridad.activo}
              onCheckedChange={(activo) =>
                formulario.setValue('activo', activo, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
            <Label htmlFor="prioridad-activa">Activa</Label>
          </div>

          {prioridad.activo && !activo ? (
            <p className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground">
              Las peticiones nuevas no podrán usar esta prioridad.
            </p>
          ) : null}
          {mensajeServidor ? (
            <p className="text-sm text-destructive" role="alert">
              {mensajeServidor}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={enviando}
              onClick={() => manejarCambioApertura(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
