// Select compartido de áreas administrativas o activas, con opción para filtrar todas.
import type { Ref } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/utilidades/cn';
import { claves } from '@/configuracion/clavesConsulta';
import { listarActivas } from '@/servicios/catalogos/areasServicio';
import { listar as listarAdmin } from '@/servicios/administracion/areasServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import type { AreaAdmin, AreaCatalogo } from '@/tipos/catalogos';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';

const VALOR_TODAS_LAS_AREAS = '__todas_las_areas__';

interface PropiedadesSelectorArea {
  id: string;
  value: number | null;
  onChange: (areaId: number | null) => void;
  soloActivas: boolean;
  incluirTodas?: boolean;
  areaActual?: { id: number; nombre: string } | null;
  triggerRef?: Ref<HTMLButtonElement>;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  classNameTrigger?: string;
}

export function SelectorArea({
  id,
  value,
  onChange,
  soloActivas,
  incluirTodas = false,
  areaActual,
  triggerRef,
  disabled = false,
  invalid = false,
  describedBy,
  className,
  classNameTrigger,
}: PropiedadesSelectorArea) {
  const consulta = useQuery<AreaCatalogo[] | AreaAdmin[]>({
    queryKey: soloActivas ? claves.catalogos.areas() : claves.admin.areas(),
    queryFn: soloActivas ? listarActivas : listarAdmin,
  });
  const opciones = consulta.data ?? [];
  const mostrarAreaActual = Boolean(
    areaActual && !opciones.some((area) => area.id === areaActual.id),
  );
  const valorSeleccion =
    value === null ? (incluirTodas ? VALOR_TODAS_LAS_AREAS : '') : String(value);

  function seleccionar(valor: string): void {
    if (valor === VALOR_TODAS_LAS_AREAS) {
      onChange(null);
      return;
    }
    const areaId = Number(valor);
    if (Number.isInteger(areaId) && areaId > 0) {
      onChange(areaId);
    }
  }

  const mensajeError = consulta.isError ? normalizarError(consulta.error).mensaje : null;
  const idError = `${id}-error`;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Select
        value={valorSeleccion}
        onValueChange={seleccionar}
        disabled={disabled || consulta.isPending || consulta.isError}
      >
        <SelectTrigger
          ref={triggerRef}
          id={id}
          className={classNameTrigger}
          aria-label="Área"
          aria-invalid={invalid}
          aria-describedby={mensajeError ? idError : describedBy}
        >
          <SelectValue
            placeholder={
              consulta.isPending
                ? 'Cargando áreas...'
                : consulta.isError
                  ? 'No fue posible cargar áreas'
                  : 'Selecciona un área'
            }
          />
        </SelectTrigger>
        <SelectContent>
          {incluirTodas ? (
            <SelectItem value={VALOR_TODAS_LAS_AREAS}>Todas las áreas</SelectItem>
          ) : null}
          {mostrarAreaActual && areaActual ? (
            <SelectItem value={String(areaActual.id)} disabled>
              {areaActual.nombre} (Inactiva)
            </SelectItem>
          ) : null}
          {opciones.map((area) => (
            <SelectItem key={area.id} value={String(area.id)}>
              {'activo' in area && !area.activo ? `${area.nombre} (Inactiva)` : area.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {mensajeError ? (
        <p id={idError} className="text-xs text-destructive" role="alert">
          {mensajeError}
        </p>
      ) : null}
    </div>
  );
}
