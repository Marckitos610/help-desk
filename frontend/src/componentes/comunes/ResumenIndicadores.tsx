// Tarjeta unificada de indicadores clave dividida en segmentos responsivos.
import { Link } from 'react-router';
import { cn } from '@/utilidades/cn';

export interface IndicadorResumen {
  etiqueta: string;
  valor: string;
  destino?: string;
  esCero?: boolean;
  destructivo?: boolean;
}

interface PropiedadesResumenIndicadores {
  indicadores: IndicadorResumen[];
  etiquetaGrupo?: string;
}

function clasesDivisorSegmento(indice: number, total: number): string {
  const esUltimaImparMovil = total % 2 === 1 && indice === total - 1;
  const esUltimaIncompletaEscritorio = total % 4 !== 0 && indice === total - 1;

  return cn(
    'border-border',
    // Separadores en rejilla de 2 columnas (móvil)
    indice >= 2 ? 'border-t' : '',
    indice % 2 === 1 ? 'border-l' : '',
    esUltimaImparMovil ? 'border-r' : '',
    // Separadores en rejilla de 4 columnas (escritorio)
    indice >= 4 ? 'lg:border-t' : 'lg:border-t-0',
    indice % 4 === 0 ? 'lg:border-l-0' : 'lg:border-l',
    esUltimaIncompletaEscritorio ? 'lg:border-r' : 'lg:border-r-0',
  );
}

export function ResumenIndicadores({
  indicadores,
  etiquetaGrupo = 'Indicadores de resumen',
}: PropiedadesResumenIndicadores) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-card shadow-sm"
      role="region"
      aria-label={etiquetaGrupo}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {indicadores.map((indicador, indice) => {
          const clasesBorde = clasesDivisorSegmento(indice, indicadores.length);
          const colorValor = indicador.destructivo
            ? 'text-destructive'
            : indicador.esCero
              ? 'text-muted-foreground'
              : 'text-foreground';
          const contenido = (
            <>
              <p className={cn('text-2xl font-semibold tabular-nums', colorValor)}>
                {indicador.valor}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{indicador.etiqueta}</p>
            </>
          );

          if (indicador.destino) {
            return (
              <Link
                key={indicador.etiqueta}
                to={indicador.destino}
                className={cn(
                  'block p-4 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  clasesBorde,
                )}
                aria-label={`${indicador.etiqueta}: ${indicador.valor}`}
              >
                {contenido}
              </Link>
            );
          }

          return (
            <div key={indicador.etiqueta} className={cn('p-4', clasesBorde)}>
              {contenido}
            </div>
          );
        })}
      </div>
    </div>
  );
}
