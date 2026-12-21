// Área accesible para seleccionar, validar, previsualizar y retirar archivos adjuntos.
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type Ref } from 'react';
import { FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { ACCEPT_ADJUNTOS, MAX_ADJUNTOS } from '@/configuracion/adjuntos';
import { obtenerMotivoRechazoArchivo } from '@/utilidades/archivos';
import { formatearTamano } from '@/utilidades/archivos';

interface PropiedadesZonaAdjuntos {
  id: string;
  value: File[];
  onChange: (archivos: File[]) => void;
  buttonRef?: Ref<HTMLButtonElement>;
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
}

export function ZonaAdjuntos({
  id,
  value,
  onChange,
  buttonRef,
  disabled = false,
  invalid = false,
  errorMessage,
}: PropiedadesZonaAdjuntos) {
  const entradaRef = useRef<HTMLInputElement>(null);
  const miniaturasRef = useRef(new Map<File, string>());
  const [miniaturas, setMiniaturas] = useState<Map<File, string>>(() => new Map());
  const [mensajesRechazo, setMensajesRechazo] = useState<string[]>([]);
  const [arrastrando, setArrastrando] = useState(false);

  useEffect(
    () => () => {
      for (const url of miniaturasRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      miniaturasRef.current.clear();
    },
    [],
  );

  function agregarArchivos(seleccion: FileList | File[]): void {
    if (disabled) {
      return;
    }
    const aceptados: File[] = [];
    const mensajes: string[] = [];

    for (const archivo of Array.from(seleccion)) {
      const duplicado = [...value, ...aceptados].some(
        (actual) => actual.name === archivo.name && actual.size === archivo.size,
      );
      if (duplicado) {
        mensajes.push(`${archivo.name}: Ya agregaste un archivo con el mismo nombre y tamaño.`);
        continue;
      }
      if (value.length + aceptados.length >= MAX_ADJUNTOS) {
        mensajes.push(`${archivo.name}: Solo puedes adjuntar hasta ${MAX_ADJUNTOS} archivos.`);
        continue;
      }

      const motivo = obtenerMotivoRechazoArchivo(archivo);
      if (motivo) {
        mensajes.push(`${archivo.name}: ${motivo}`);
        continue;
      }
      aceptados.push(archivo);
    }

    setMensajesRechazo(mensajes);
    if (aceptados.length > 0) {
      const nuevasMiniaturas = new Map(miniaturasRef.current);
      for (const archivo of aceptados) {
        if (archivo.type.startsWith('image/')) {
          nuevasMiniaturas.set(archivo, URL.createObjectURL(archivo));
        }
      }
      miniaturasRef.current = nuevasMiniaturas;
      setMiniaturas(nuevasMiniaturas);
      onChange([...value, ...aceptados]);
    }
  }

  function quitarArchivo(archivo: File): void {
    const miniatura = miniaturasRef.current.get(archivo);
    if (miniatura) {
      URL.revokeObjectURL(miniatura);
      const nuevasMiniaturas = new Map(miniaturasRef.current);
      nuevasMiniaturas.delete(archivo);
      miniaturasRef.current = nuevasMiniaturas;
      setMiniaturas(nuevasMiniaturas);
    }
    onChange(value.filter((actual) => actual !== archivo));
  }

  function manejarSeleccion(evento: ChangeEvent<HTMLInputElement>): void {
    if (evento.currentTarget.files) {
      agregarArchivos(evento.currentTarget.files);
    }
    evento.currentTarget.value = '';
  }

  function manejarArrastre(evento: DragEvent<HTMLDivElement>): void {
    evento.preventDefault();
    evento.stopPropagation();
    setArrastrando(evento.type === 'dragenter' || evento.type === 'dragover');
    if (evento.type === 'drop') {
      setArrastrando(false);
      agregarArchivos(evento.dataTransfer.files);
    }
  }

  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const descripciones = errorMessage ? `${idAyuda} ${idError}` : idAyuda;

  return (
    <div className="space-y-3">
      <div
        className={`space-y-3 rounded-md border border-dashed p-4 transition-colors ${
          arrastrando ? 'border-foreground bg-accent' : 'border-border'
        }`}
        onDragEnter={manejarArrastre}
        onDragOver={manejarArrastre}
        onDragLeave={manejarArrastre}
        onDrop={manejarArrastre}
        aria-label="Zona para adjuntar archivos"
      >
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Paperclip className="size-4" aria-hidden="true" />
            <span>Adjunta evidencia si ayuda a describir el caso.</span>
          </div>
          <Button
            ref={buttonRef}
            type="button"
            variant="outline"
            disabled={disabled || value.length >= MAX_ADJUNTOS}
            aria-invalid={invalid}
            aria-describedby={descripciones}
            onClick={() => entradaRef.current?.click()}
          >
            Seleccionar archivos
          </Button>
        </div>
        <input
          ref={entradaRef}
          id={id}
          className="sr-only"
          type="file"
          multiple
          accept={ACCEPT_ADJUNTOS}
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          onChange={manejarSeleccion}
        />
        <p id={idAyuda} className="text-xs text-muted-foreground">
          Hasta 3 archivos de 5 MB: JPG, PNG, WEBP, PDF, DOCX o XLSX.
        </p>
        {value.length > 0 ? (
          <ul className="space-y-2" aria-label="Archivos seleccionados">
            {value.map((archivo) => {
              const miniatura = miniaturas.get(archivo);
              const esImagen = archivo.type.startsWith('image/');
              return (
                <li
                  key={`${archivo.name}-${archivo.size}-${archivo.lastModified}`}
                  className="flex min-w-0 items-center gap-3 rounded-md border border-border p-2"
                >
                  {esImagen && miniatura ? (
                    <img
                      src={miniatura}
                      alt={`Vista previa de ${archivo.name}`}
                      className="size-10 shrink-0 rounded object-cover"
                    />
                  ) : esImagen ? (
                    <ImageIcon
                      className="size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText
                      className="size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm" title={archivo.name}>
                      {archivo.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {formatearTamano(archivo.size)}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    aria-label={`Quitar ${archivo.name}`}
                    disabled={disabled}
                    onClick={() => quitarArchivo(archivo)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {mensajesRechazo.length > 0 ? (
        <ul className="space-y-1 text-sm text-destructive" aria-live="polite">
          {mensajesRechazo.map((mensaje, indice) => (
            <li key={`${indice}-${mensaje}`}>{mensaje}</li>
          ))}
        </ul>
      ) : null}
      {errorMessage ? (
        <p id={idError} className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
