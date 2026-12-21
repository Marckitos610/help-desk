// Hilo cronológico de comentarios con texto plano y adjuntos autenticados.
import { ETIQUETAS_ROL } from '@/utilidades/roles';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { FormularioComentario } from '@/componentes/peticiones/FormularioComentario';
import { ListaAdjuntos } from '@/componentes/peticiones/ListaAdjuntos';
import type { ComentarioPeticion } from '@/tipos/peticiones';
import { EnlacePerfil } from '@/componentes/comunes/EnlacePerfil';

interface PropiedadesHiloComentarios {
  folio: string;
  comentarios: ComentarioPeticion[];
  puedeComentar: boolean;
}

function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export function HiloComentarios({ folio, comentarios, puedeComentar }: PropiedadesHiloComentarios) {
  const { usuario } = useAutenticacion();

  return (
    <section className="space-y-5" aria-label="Comentarios de la petición">
      {comentarios.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aún no hay comentarios.</p>
      ) : (
        <ol className="space-y-4">
          {comentarios.map((comentario) => {
            const esPropio = comentario.autor.id === usuario?.id;
            return (
              <li
                key={comentario.id}
                className={`max-w-3xl rounded-lg border border-border p-4 ${
                  esPropio ? 'bg-muted' : 'bg-card'
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <EnlacePerfil
                    persona={comentario.autor}
                    complemento={ETIQUETAS_ROL[comentario.autor.rol]}
                  />
                  {esPropio ? (
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs">
                      Tú
                    </span>
                  ) : null}
                  <time
                    className="ml-auto text-xs text-muted-foreground"
                    dateTime={comentario.fecha}
                  >
                    {formatearFecha(comentario.fecha)}
                  </time>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm">{comentario.texto}</p>
                {comentario.adjuntos.length > 0 ? (
                  <div className="mt-3">
                    <ListaAdjuntos folio={folio} adjuntos={comentario.adjuntos} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
      {puedeComentar ? (
        <FormularioComentario folio={folio} />
      ) : (
        <p className="rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">
          Esta petición está cerrada; ya no admite comentarios
        </p>
      )}
    </section>
  );
}
