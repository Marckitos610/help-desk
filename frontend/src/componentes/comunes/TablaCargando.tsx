// Esqueletos responsivos para tablas administrativas mientras se cargan los datos.
import { Skeleton } from '@/componentes/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/componentes/ui/table';

interface PropiedadesTablaCargando {
  columnas: number;
  filas?: number;
}

export function TablaCargando({ columnas, filas = 4 }: PropiedadesTablaCargando) {
  const indicesFila = Array.from({ length: filas }, (_, indice) => indice);
  const indicesColumna = Array.from({ length: columnas }, (_, indice) => indice);

  return (
    <div role="status" aria-label="Cargando datos">
      <div className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              {indicesColumna.map((indice) => (
                <TableHead key={indice}>
                  <Skeleton className="h-4 w-20" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {indicesFila.map((fila) => (
              <TableRow key={fila}>
                {indicesColumna.map((columna) => (
                  <TableCell key={columna}>
                    <Skeleton className="h-4 w-full max-w-48" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="space-y-3 md:hidden">
        {indicesFila.map((fila) => (
          <div className="space-y-3 rounded-md border border-border bg-card p-4" key={fila}>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
