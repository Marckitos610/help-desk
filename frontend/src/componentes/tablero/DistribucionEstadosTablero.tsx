// Distribución horizontal de peticiones por estado con alternativa textual.
import { ORDEN_ESTADOS_PETICION, ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import type { EstadoPeticion } from '@/tipos/peticiones';
import type { ResumenTableroArea } from '@/tipos/tablero';

const COLORES_SEGMENTO = [
  'bg-primary',
  'bg-primary/80',
  'bg-secondary-foreground/70',
  'bg-secondary-foreground/50',
  'bg-muted-foreground/70',
  'bg-muted-foreground/40',
];

interface PropiedadesDistribucionEstadosTablero {
  porEstado: ResumenTableroArea['porEstado'];
}

export function DistribucionEstadosTablero({ porEstado }: PropiedadesDistribucionEstadosTablero) {
  const total = ORDEN_ESTADOS_PETICION.reduce((suma, estado) => suma + (porEstado[estado] ?? 0), 0);

  return (
    <section className="space-y-4" aria-labelledby="distribucion-estados-titulo">
      <h3 id="distribucion-estados-titulo" className="text-lg font-semibold">
        Distribución por estado
      </h3>
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No hay peticiones para mostrar.</p>
      ) : (
        <>
          <div
            className="flex h-3 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`Distribución de ${total} peticiones entre los estados`}
          >
            {ORDEN_ESTADOS_PETICION.map((estado, indice) => {
              const cantidad = porEstado[estado] ?? 0;
              return cantidad > 0 ? (
                <span
                  key={estado}
                  className={COLORES_SEGMENTO[indice]}
                  style={{ width: `${(cantidad / total) * 100}%` }}
                />
              ) : null;
            })}
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {ORDEN_ESTADOS_PETICION.map((estado: EstadoPeticion) => {
              const Icono = ESTADOS_PETICION[estado].Icono;
              return (
                <li key={estado} className="flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Icono className="size-4" aria-hidden="true" />
                    {ESTADOS_PETICION[estado].etiqueta}
                  </span>
                  <span className="font-medium tabular-nums">{porEstado[estado] ?? 0}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
