// Formulario modal para crear y actualizar áreas del catálogo administrativo.
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { areaEsquema } from '@/esquemas/areaEsquema';
import { useActualizarArea } from '@/ganchos/administracion/useActualizarArea';
import { useCrearArea } from '@/ganchos/administracion/useCrearArea';
import { normalizarError } from '@/servicios/clienteHttp';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';
import type { AreaAdmin, SolicitudAreaApi } from '@/tipos/catalogos';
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
import { Textarea } from '@/componentes/ui/textarea';

interface PropiedadesDialogoArea {
  open: boolean;
  area: AreaAdmin | null;
  onOpenChange: (open: boolean) => void;
}

export function DialogoArea({ open, area, onOpenChange }: PropiedadesDialogoArea) {
  const [mensajeServidor, setMensajeServidor] = useState('');
  const crearArea = useCrearArea();
  const actualizarArea = useActualizarArea();
  const formulario = useForm<SolicitudAreaApi>({
    resolver: zodResolver(areaEsquema),
    defaultValues: { nombre: '', descripcion: '' },
  });
  const descripcion = useWatch({ control: formulario.control, name: 'descripcion' });
  const enviando = crearArea.isPending || actualizarArea.isPending;

  useEffect(() => {
    if (open) {
      formulario.reset({
        nombre: area?.nombre ?? '',
        descripcion: area?.descripcion ?? '',
      });
    }
  }, [area, formulario, open]);

  function manejarCambioApertura(abierto: boolean): void {
    if (!abierto) {
      setMensajeServidor('');
    }
    onOpenChange(abierto);
  }

  async function guardar(solicitud: SolicitudAreaApi): Promise<void> {
    setMensajeServidor('');
    try {
      if (area) {
        await actualizarArea.mutateAsync({ id: area.id, solicitud });
        toast.success('Área actualizada');
      } else {
        await crearArea.mutateAsync(solicitud);
        toast.success('Área creada');
      }
      manejarCambioApertura(false);
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      setMensajeServidor(resultado.mensaje);
    }
  }

  const errorNombre = formulario.formState.errors.nombre?.message;
  const errorDescripcion = formulario.formState.errors.descripcion?.message;

  return (
    <Dialog open={open} onOpenChange={manejarCambioApertura}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{area ? 'Editar área' : 'Nueva área'}</DialogTitle>
          <DialogDescription>
            {area
              ? 'Actualiza el nombre y la descripción del área.'
              : 'Registra un área para dirigir las peticiones.'}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={formulario.handleSubmit(guardar)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="area-nombre">Nombre</Label>
            <Input
              id="area-nombre"
              maxLength={80}
              autoComplete="off"
              aria-invalid={Boolean(errorNombre)}
              aria-describedby={errorNombre ? 'area-nombre-error' : undefined}
              {...formulario.register('nombre')}
            />
            {errorNombre ? (
              <p id="area-nombre-error" className="text-sm text-destructive">
                {errorNombre}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="area-descripcion">Descripción</Label>
              <span className="text-xs text-muted-foreground">
                {descripcion?.length ?? 0}/255 caracteres
              </span>
            </div>
            <Textarea
              id="area-descripcion"
              rows={4}
              maxLength={255}
              aria-invalid={Boolean(errorDescripcion)}
              aria-describedby={errorDescripcion ? 'area-descripcion-error' : undefined}
              {...formulario.register('descripcion')}
            />
            {errorDescripcion ? (
              <p id="area-descripcion-error" className="text-sm text-destructive">
                {errorDescripcion}
              </p>
            ) : null}
          </div>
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
