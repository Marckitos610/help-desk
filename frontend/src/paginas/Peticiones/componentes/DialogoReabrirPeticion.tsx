// Solicita y valida el motivo obligatorio para reabrir una petición resuelta.
import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/componentes/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { Label } from '@/componentes/ui/label';
import { Textarea } from '@/componentes/ui/textarea';
import { useReabrirPeticion } from '@/ganchos/peticiones/useReabrirPeticion';
import { normalizarError } from '@/servicios/clienteHttp';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';

const motivoReaperturaEsquema = z.object({
  motivo: z
    .string()
    .trim()
    .min(10, 'Escribe al menos 10 caracteres.')
    .max(500, 'Máximo 500 caracteres.'),
});

type DatosMotivoReapertura = z.input<typeof motivoReaperturaEsquema>;

interface PropiedadesDialogoReabrirPeticion {
  open: boolean;
  folio: string;
  onOpenChange: (open: boolean) => void;
}

export function DialogoReabrirPeticion({
  open,
  folio,
  onOpenChange,
}: PropiedadesDialogoReabrirPeticion) {
  const mutacion = useReabrirPeticion();
  const [mensajeError, setMensajeError] = useState('');
  const claveIdempotenciaRef = useRef<string | null>(null);
  const formulario = useForm<DatosMotivoReapertura>({
    resolver: zodResolver(motivoReaperturaEsquema),
    defaultValues: { motivo: '' },
  });
  const motivo = useWatch({ control: formulario.control, name: 'motivo' }) ?? '';
  const errorMotivo = formulario.formState.errors.motivo?.message;

  function cambiarAbierto(abierto: boolean): void {
    if (!abierto) {
      formulario.reset({ motivo: '' });
      setMensajeError('');
      claveIdempotenciaRef.current = null;
    }
    onOpenChange(abierto);
  }

  async function enviar(datos: DatosMotivoReapertura): Promise<void> {
    setMensajeError('');
    try {
      const claveIdempotencia = claveIdempotenciaRef.current ?? window.crypto.randomUUID();
      claveIdempotenciaRef.current = claveIdempotencia;
      await mutacion.mutateAsync({ folio, motivo: datos.motivo, claveIdempotencia });
      toast.success('Petición reabierta');
      formulario.reset({ motivo: '' });
      claveIdempotenciaRef.current = null;
      onOpenChange(false);
      mutacion.reset();
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      setMensajeError(resultado.mensaje);
      if (resultado.erroresCampo.motivo) {
        formulario.setFocus('motivo');
      }
      mutacion.reset();
    }
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    void formulario.handleSubmit(enviar)(evento);
  }

  const cargando = formulario.formState.isSubmitting || mutacion.isPending;

  return (
    <Dialog open={open} onOpenChange={cambiarAbierto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reabrir petición</DialogTitle>
          <DialogDescription>
            Explica qué parte de la solución no atendió tu caso.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" noValidate onSubmit={manejarEnvio}>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={`motivo-reapertura-${folio}`}>Motivo</Label>
              <span className="text-xs text-muted-foreground">{motivo.length}/500 caracteres</span>
            </div>
            <Textarea
              id={`motivo-reapertura-${folio}`}
              rows={4}
              maxLength={500}
              disabled={cargando}
              aria-invalid={Boolean(errorMotivo)}
              aria-describedby={errorMotivo ? `motivo-reapertura-error-${folio}` : undefined}
              {...formulario.register('motivo')}
            />
            {errorMotivo ? (
              <p id={`motivo-reapertura-error-${folio}`} className="text-sm text-destructive">
                {errorMotivo}
              </p>
            ) : null}
          </div>
          {mensajeError ? (
            <p className="text-sm text-destructive" role="alert">
              {mensajeError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={cargando}
              onClick={() => cambiarAbierto(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={cargando}>
              Reabrir petición
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
