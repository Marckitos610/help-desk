// Formulario modal para crear y editar tipos de incidencia por área.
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
import { Textarea } from '@/componentes/ui/textarea';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { tipoIncidenciaEsquema } from '@/esquemas/tipoIncidenciaEsquema';
import { useActualizarTipoIncidencia } from '@/ganchos/administracion/useActualizarTipoIncidencia';
import { useCrearTipoIncidencia } from '@/ganchos/administracion/useCrearTipoIncidencia';
import { normalizarError } from '@/servicios/clienteHttp';
import type { SolicitudTipoIncidenciaApi, TipoIncidenciaAdmin } from '@/tipos/catalogos';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';

interface PropiedadesDialogoTipoIncidencia {
  open: boolean;
  tipo: TipoIncidenciaAdmin | null;
  areaActual: { id: number; nombre: string } | null;
  onOpenChange: (open: boolean) => void;
}

export function DialogoTipoIncidencia({
  open,
  tipo,
  areaActual,
  onOpenChange,
}: PropiedadesDialogoTipoIncidencia) {
  const [mensajeServidor, setMensajeServidor] = useState('');
  const crearTipo = useCrearTipoIncidencia();
  const actualizarTipo = useActualizarTipoIncidencia();
  const formulario = useForm<SolicitudTipoIncidenciaApi>({
    resolver: zodResolver(tipoIncidenciaEsquema),
    defaultValues: { areaId: 0, nombre: '', descripcion: '' },
  });
  const areaId = useWatch({ control: formulario.control, name: 'areaId' });
  const descripcion = useWatch({ control: formulario.control, name: 'descripcion' });
  const enviando = crearTipo.isPending || actualizarTipo.isPending;
  const errorArea = formulario.formState.errors.areaId?.message;
  const errorNombre = formulario.formState.errors.nombre?.message;
  const errorDescripcion = formulario.formState.errors.descripcion?.message;

  useEffect(() => {
    if (open) {
      formulario.reset({
        areaId: tipo?.areaId ?? 0,
        nombre: tipo?.nombre ?? '',
        descripcion: tipo?.descripcion ?? '',
      });
    }
  }, [formulario, open, tipo]);

  function manejarCambioApertura(abierto: boolean): void {
    if (!abierto) {
      setMensajeServidor('');
    }
    onOpenChange(abierto);
  }

  async function guardar(solicitud: SolicitudTipoIncidenciaApi): Promise<void> {
    setMensajeServidor('');
    try {
      if (tipo) {
        await actualizarTipo.mutateAsync({
          id: tipo.id,
          areaIdAnterior: tipo.areaId,
          solicitud,
        });
        toast.success('Tipo de incidencia actualizado');
      } else {
        await crearTipo.mutateAsync(solicitud);
        toast.success('Tipo de incidencia creado');
      }
      manejarCambioApertura(false);
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      setMensajeServidor(resultado.mensaje);
    }
  }

  return (
    <Dialog open={open} onOpenChange={manejarCambioApertura}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {tipo ? 'Editar tipo de incidencia' : 'Nuevo tipo de incidencia'}
          </DialogTitle>
          <DialogDescription>
            Define el área que atenderá este tipo de reporte o solicitud.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={formulario.handleSubmit(guardar)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="tipo-area">Área</Label>
            <SelectorArea
              id="tipo-area"
              soloActivas
              value={areaId > 0 ? areaId : null}
              onChange={(seleccionada) =>
                formulario.setValue('areaId', seleccionada ?? 0, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              areaActual={tipo?.areaId === areaActual?.id ? areaActual : null}
              invalid={Boolean(errorArea)}
              describedBy={errorArea ? 'tipo-area-error' : undefined}
            />
            {errorArea ? (
              <p id="tipo-area-error" className="text-sm text-destructive">
                {errorArea}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="tipo-nombre">Nombre</Label>
            <Input
              id="tipo-nombre"
              maxLength={100}
              aria-invalid={Boolean(errorNombre)}
              aria-describedby={errorNombre ? 'tipo-nombre-error' : undefined}
              {...formulario.register('nombre')}
            />
            {errorNombre ? (
              <p id="tipo-nombre-error" className="text-sm text-destructive">
                {errorNombre}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="tipo-descripcion">Descripción</Label>
              <span className="text-xs text-muted-foreground">
                {descripcion?.length ?? 0}/255 caracteres
              </span>
            </div>
            <Textarea
              id="tipo-descripcion"
              rows={4}
              maxLength={255}
              aria-invalid={Boolean(errorDescripcion)}
              aria-describedby={errorDescripcion ? 'tipo-descripcion-error' : undefined}
              {...formulario.register('descripcion')}
            />
            {errorDescripcion ? (
              <p id="tipo-descripcion-error" className="text-sm text-destructive">
                {errorDescripcion}
              </p>
            ) : null}
          </div>

          {tipo && areaId !== tipo.areaId ? (
            <p className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground">
              Las peticiones ya registradas conservan su clasificación actual.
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
