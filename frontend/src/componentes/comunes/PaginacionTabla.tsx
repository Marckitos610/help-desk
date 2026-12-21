// Controles accesibles de paginación para tablas que usan índices de página base cero.
import { useId } from 'react';
import { Label } from '@/componentes/ui/label';
import { Button } from '@/componentes/ui/button';
import { Pagination, PaginationContent, PaginationItem } from '@/componentes/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';

interface PropiedadesPaginacionTabla {
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
  onCambiarPagina: (pagina: number) => void;
  onCambiarTamano: (tamano: number) => void;
}

export function PaginacionTabla({
  pagina,
  tamano,
  totalElementos,
  totalPaginas,
  onCambiarPagina,
  onCambiarTamano,
}: PropiedadesPaginacionTabla) {
  const primero = totalElementos === 0 ? 0 : pagina * tamano + 1;
  const ultimo = Math.min((pagina + 1) * tamano, totalElementos);
  const idTamano = useId();

  return (
    <Pagination aria-label="Paginación de resultados">
      <PaginationContent className="w-full flex-wrap justify-between gap-3">
        <PaginationItem>
          <span className="text-sm text-muted-foreground">
            Mostrando {primero}–{ultimo} de {totalElementos}
          </span>
        </PaginationItem>
        <PaginationItem className="flex items-center gap-2">
          <Label htmlFor={idTamano} className="sr-only">
            Resultados por página
          </Label>
          <Select value={String(tamano)} onValueChange={(valor) => onCambiarTamano(Number(valor))}>
            <SelectTrigger id={idTamano} className="w-20" aria-label="Tamaño de página">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </PaginationItem>
        <PaginationItem className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Página anterior"
            disabled={pagina <= 0}
            onClick={() => onCambiarPagina(pagina - 1)}
          >
            Anterior
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Página siguiente"
            disabled={totalPaginas === 0 || pagina >= totalPaginas - 1}
            onClick={() => onCambiarPagina(pagina + 1)}
          >
            Siguiente
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
