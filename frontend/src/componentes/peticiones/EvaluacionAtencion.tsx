// Evaluación accesible con calificación de una a cinco estrellas y comentario opcional.
import { zodResolver } from '@hookform/resolvers/zod';
import { Star } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { RadioGroup, RadioGroupItem } from '@/componentes/ui/radio-group';
import { Textarea } from '@/componentes/ui/textarea';
import { useEvaluarPeticion } from '@/ganchos/peticiones/useEvaluarPeticion';
import { normalizarError } from '@/servicios/clienteHttp';
import type { EvaluacionPeticion } from '@/tipos/peticiones';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';

const evaluacionFormularioEsquema = z.object({
  calificacion: z.number().int().min(1, 'Selecciona una calificación.').max(5),
  comentario: z.string().trim().max(500, 'Máximo 500 caracteres.').optional(),
});

type DatosEvaluacion = z.input<typeof evaluacionFormularioEsquema>;

interface PropiedadesEvaluacionAtencion {
  folio: string;
  evaluacion: EvaluacionPeticion | null;
}

function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

function EstrellasSoloLectura({ calificacion }: { calificacion: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${calificacion} de 5`}>
      {Array.from({ length: 5 }, (_, indice) => (
        <Star
          key={indice}
          className={`size-5 ${indice < calificacion ? 'fill-foreground text-foreground' : 'text-muted-foreground'}`}
          aria-hidden="true"
        />
      ))}
      <span className="ml-2 text-sm text-muted-foreground">{calificacion} de 5</span>
    </div>
  );
}

export function EvaluacionAtencion({ folio, evaluacion }: PropiedadesEvaluacionAtencion) {
  const mutacion = useEvaluarPeticion();
  const [mensajeError, setMensajeError] = useState('');
  const claveIdempotenciaRef = useRef<string | null>(null);
  const formulario = useForm<DatosEvaluacion>({
    resolver: zodResolver(evaluacionFormularioEsquema),
    defaultValues: { calificacion: 0, comentario: '' },
  });
  const comentario = useWatch({ control: formulario.control, name: 'comentario' }) ?? '';
  const errorCalificacion = formulario.formState.errors.calificacion?.message;
  const errorComentario = formulario.formState.errors.comentario?.message;

  if (evaluacion) {
    return (
      <section
        className="space-y-3 rounded-lg border border-border p-4"
        aria-labelledby="evaluacion-titulo"
      >
        <h2 id="evaluacion-titulo" className="font-semibold">
          Evaluación de la atención
        </h2>
        <EstrellasSoloLectura calificacion={evaluacion.calificacion} />
        <p className="whitespace-pre-wrap break-words text-sm">
          {evaluacion.comentario || 'No se agregó un comentario.'}
        </p>
        <time className="block text-xs text-muted-foreground" dateTime={evaluacion.fecha}>
          {formatearFecha(evaluacion.fecha)}
        </time>
      </section>
    );
  }

  function enfocarError(errores: FieldErrors<DatosEvaluacion>): void {
    if (errores.calificacion) {
      formulario.setFocus('calificacion');
    } else if (errores.comentario) {
      formulario.setFocus('comentario');
    }
  }

  async function enviar(datos: DatosEvaluacion): Promise<void> {
    setMensajeError('');
    try {
      const claveIdempotencia = claveIdempotenciaRef.current ?? window.crypto.randomUUID();
      claveIdempotenciaRef.current = claveIdempotencia;
      await mutacion.mutateAsync({
        folio,
        claveIdempotencia,
        calificacion: datos.calificacion,
        ...(datos.comentario?.trim() ? { comentario: datos.comentario.trim() } : {}),
      });
      toast.success('Gracias por tu evaluación');
      formulario.reset({ calificacion: 0, comentario: '' });
      claveIdempotenciaRef.current = null;
      mutacion.reset();
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      setMensajeError(resultado.mensaje);
      enfocarError({
        calificacion: resultado.erroresCampo.calificacion
          ? { type: 'server', message: resultado.erroresCampo.calificacion }
          : undefined,
        comentario: resultado.erroresCampo.comentario
          ? { type: 'server', message: resultado.erroresCampo.comentario }
          : undefined,
      });
      mutacion.reset();
    }
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    void formulario.handleSubmit(enviar, enfocarError)(evento);
  }

  return (
    <section
      className="space-y-4 rounded-lg border border-border p-4"
      aria-labelledby="evaluacion-titulo"
    >
      <div>
        <h2 id="evaluacion-titulo" className="font-semibold">
          Evalúa la atención recibida
        </h2>
        <p className="text-sm text-muted-foreground">Tu evaluación ayuda a mejorar el servicio.</p>
      </div>
      <form className="space-y-4" noValidate onSubmit={manejarEnvio}>
        <div className="space-y-2">
          <Label id="evaluacion-calificacion-label">Calificación</Label>
          <Controller
            control={formulario.control}
            name="calificacion"
            render={({ field }) => (
              <RadioGroup
                value={field.value > 0 ? String(field.value) : ''}
                onValueChange={(valor) => field.onChange(Number(valor))}
                aria-labelledby="evaluacion-calificacion-label"
                aria-invalid={Boolean(errorCalificacion)}
                aria-describedby={errorCalificacion ? 'evaluacion-calificacion-error' : undefined}
                className="flex flex-wrap gap-2"
              >
                {Array.from({ length: 5 }, (_, indice) => {
                  const calificacion = indice + 1;
                  return (
                    <Label
                      key={calificacion}
                      htmlFor={`evaluacion-${calificacion}`}
                      className="cursor-pointer rounded-md border border-border p-2 focus-within:ring-2 focus-within:ring-ring"
                    >
                      <RadioGroupItem
                        ref={calificacion === 1 ? field.ref : undefined}
                        className="sr-only"
                        id={`evaluacion-${calificacion}`}
                        value={String(calificacion)}
                        aria-label={`${calificacion} de 5`}
                      />
                      <Star
                        className={`size-6 ${
                          field.value >= calificacion
                            ? 'fill-foreground text-foreground'
                            : 'text-muted-foreground'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="sr-only">{calificacion} de 5</span>
                    </Label>
                  );
                })}
              </RadioGroup>
            )}
          />
          {errorCalificacion ? (
            <p id="evaluacion-calificacion-error" className="text-sm text-destructive">
              {errorCalificacion}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`evaluacion-comentario-${folio}`}>Comentario (opcional)</Label>
            <span className="text-xs text-muted-foreground">
              {comentario.length}/500 caracteres
            </span>
          </div>
          <Textarea
            id={`evaluacion-comentario-${folio}`}
            maxLength={500}
            rows={3}
            aria-invalid={Boolean(errorComentario)}
            aria-describedby={errorComentario ? 'evaluacion-comentario-error' : undefined}
            {...formulario.register('comentario')}
          />
          {errorComentario ? (
            <p id="evaluacion-comentario-error" className="text-sm text-destructive">
              {errorComentario}
            </p>
          ) : null}
        </div>
        {mensajeError ? (
          <p className="text-sm text-destructive" role="alert">
            {mensajeError}
          </p>
        ) : null}
        <Button type="submit" disabled={formulario.formState.isSubmitting || mutacion.isPending}>
          Enviar evaluación
        </Button>
      </form>
    </section>
  );
}
