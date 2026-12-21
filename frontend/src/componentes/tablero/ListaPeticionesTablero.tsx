// Lista accesible de peticiones recientes o que requieren atención.
import { Link } from 'react-router';
import { InsigniaEstadoPeticion } from '@/componentes/peticiones/InsigniaEstadoPeticion';
import { InsigniaPrioridad } from '@/componentes/peticiones/InsigniaPrioridad';
import { IndicadorVencimiento } from '@/componentes/peticiones/IndicadorVencimiento';
import type { PeticionResumen } from '@/tipos/peticiones';

interface PropiedadesListaPeticionesTablero {
  titulo: string;
  peticiones: PeticionResumen[];
  mensajeVacio: string;
}

export function ListaPeticionesTablero({
  titulo,
  peticiones,
  mensajeVacio,
}: PropiedadesListaPeticionesTablero) {
  const idTitulo = `lista-tablero-${titulo.toLocaleLowerCase('es-MX').replaceAll(' ', '-')}`;

  return (
    <section className="space-y-4" aria-labelledby={idTitulo}>
      <h3 id={idTitulo} className="text-lg font-semibold">
        {titulo}
      </h3>
      {peticiones.length === 0 ? (
        <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
          {mensajeVacio}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {peticiones.map((peticion) => (
            <li key={peticion.folio}>
              <article className="space-y-3 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <Link
                      to={`/peticiones/${encodeURIComponent(peticion.folio)}`}
                      className="font-mono text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {peticion.folio}
                    </Link>
                    <p className="line-clamp-2 font-medium">{peticion.asunto}</p>
                    <p className="text-sm text-muted-foreground">
                      {peticion.area.nombre} · {peticion.tipoIncidencia.nombre}
                    </p>
                  </div>
                  <InsigniaEstadoPeticion estado={peticion.estado} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                  <span className="text-muted-foreground">
                    Solicitante: {peticion.solicitante.nombreCompleto}
                  </span>
                  <span className="text-muted-foreground">
                    Responsable: {peticion.responsable?.nombreCompleto ?? 'Sin asignar'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <InsigniaPrioridad prioridad={peticion.prioridad} />
                  <IndicadorVencimiento
                    fechaCreacion={peticion.fechaCreacion}
                    fechaVencimiento={peticion.fechaVencimiento}
                    estado={peticion.estado}
                    tiempoObjetivoMinutos={peticion.prioridad.tiempoObjetivoMinutos}
                  />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
