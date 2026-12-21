// Formulario controlado para comentarios y adjuntos con reintento idempotente.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import axios from 'axios';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { z } from 'zod';
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { Progress } from '@/componentes/ui/progress';
import { Textarea } from '@/componentes/ui/textarea';
import { ZonaAdjuntos } from '@/componentes/peticiones/ZonaAdjuntos';
import { useCrearComentario } from '@/ganchos/peticiones/useCrearComentario';
import { normalizarError } from '@/servicios/clienteHttp';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';

const comentarioFormularioEsquema = z.object({
  texto: z.string().trim().min(1, 'Escribe un comentario.').max(2000, 'Máximo 2000 caracteres.'),
  archivos: z.array(z.custom<File>()).max(3, 'Puedes adjuntar hasta 3 archivos.'),
});

type DatosFormularioComentario = z.input<typeof comentarioFormularioEsquema>;

const VALORES_INICIALES: DatosFormularioComentario = { texto: '', archivos: [] };
const CAMPOS_EN_ORDEN: (keyof DatosFormularioComentario)[] = ['texto', 'archivos'];
const ARCHIVOS_VACIOS: File[] = [];

interface PropiedadesFormularioComentario {
  folio: string;
}

function esErrorDeRed(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (!error.response ||
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ERR_NETWORK')
  );
}

export function FormularioComentario({ folio }: PropiedadesFormularioComentario) {
  const mutacion = useCrearComentario();
  const formulario = useForm<DatosFormularioComentario>({
    resolver: zodResolver(comentarioFormularioEsquema),
    defaultValues: VALORES_INICIALES,
  });
  const texto = useWatch({ control: formulario.control, name: 'texto' }) ?? '';
  const archivos = useWatch({ control: formulario.control, name: 'archivos' }) ?? ARCHIVOS_VACIOS;
  const errorRedRef = useRef(false);
  const claveRef = useRef<string | null>(null);
  const envioEnCursoRef = useRef(false);
  const [mensajeError, setMensajeError] = useState('');
  const [esErrorRed, setEsErrorRed] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [mensajeExito, setMensajeExito] = useState('');
  const errores = formulario.formState.errors;
  const enviando = formulario.formState.isSubmitting || mutacion.isPending;

  useEffect(() => {
    if (errorRedRef.current) {
      errorRedRef.current = false;
      claveRef.current = null;
      setEsErrorRed(false);
      setMensajeError('');
    }
  }, [texto, archivos]);

  function enfocarPrimerError(erroresFormulario: FieldErrors<DatosFormularioComentario>): void {
    const campo = CAMPOS_EN_ORDEN.find((nombre) => Boolean(erroresFormulario[nombre]));
    if (campo) {
      formulario.setFocus(campo);
    }
  }

  async function enviar(datos: DatosFormularioComentario): Promise<void> {
    if (envioEnCursoRef.current) {
      return;
    }
    envioEnCursoRef.current = true;
    setMensajeError('');
    setEsErrorRed(false);
    errorRedRef.current = false;
    setMensajeExito('');
    setProgreso(0);
    try {
      if (!claveRef.current) {
        claveRef.current = window.crypto.randomUUID();
      }
      await mutacion.mutateAsync({
        folio,
        texto: datos.texto,
        archivos: datos.archivos,
        claveIdempotencia: claveRef.current,
        alProgresar: setProgreso,
      });
      claveRef.current = null;
      formulario.reset(VALORES_INICIALES);
      setMensajeExito('Comentario enviado');
      mutacion.reset();
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
      enfocarPrimerError(error ? resultado.erroresCampo : {});
      setMensajeError(resultado.mensaje);
      const esRed = esErrorDeRed(error);
      errorRedRef.current = esRed;
      setEsErrorRed(esRed);
      if (!esRed) {
        claveRef.current = null;
      }
      mutacion.reset();
    } finally {
      envioEnCursoRef.current = false;
    }
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    void formulario.handleSubmit(enviar, enfocarPrimerError)(evento);
  }

  const errorTexto = errores.texto?.message;
  const errorArchivos = errores.archivos?.message;

  return (
    <form
      className="space-y-4 rounded-lg border border-border p-4"
      noValidate
      onSubmit={manejarEnvio}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={`comentario-${folio}`}>Agregar comentario</Label>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {texto.length}/2000 caracteres
          </span>
        </div>
        <Textarea
          id={`comentario-${folio}`}
          rows={4}
          maxLength={2000}
          disabled={enviando}
          aria-invalid={Boolean(errorTexto)}
          aria-describedby={errorTexto ? `comentario-error-${folio}` : undefined}
          {...formulario.register('texto')}
        />
        {errorTexto ? (
          <p id={`comentario-error-${folio}`} className="text-sm text-destructive">
            {errorTexto}
          </p>
        ) : null}
      </div>
      <Controller
        control={formulario.control}
        name="archivos"
        render={({ field }) => (
          <ZonaAdjuntos
            id={`comentario-archivos-${folio}`}
            value={field.value}
            onChange={field.onChange}
            buttonRef={field.ref}
            disabled={enviando}
            invalid={Boolean(errorArchivos)}
            errorMessage={errorArchivos}
          />
        )}
      />
      {mensajeError ? (
        <Alert variant="destructive">
          <AlertTitle>No fue posible enviar el comentario</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
            <span>{mensajeError}</span>
            {esErrorRed ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={enviando}
                onClick={() => void formulario.handleSubmit(enviar, enfocarPrimerError)()}
              >
                Reintentar
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
      {enviando && archivos.length > 0 ? (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="flex justify-between gap-2 text-sm">
            <span>Enviando comentario...</span>
            <span>{progreso}%</span>
          </div>
          <Progress value={progreso} aria-label={`Carga de archivos: ${progreso}%`} />
        </div>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {mensajeExito}
        </p>
        <Button type="submit" disabled={enviando}>
          {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Enviar comentario
        </Button>
      </div>
    </form>
  );
}
