// Campo reutilizable con el dominio de empresa fijo y el diseño del formulario de acceso.
import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { DOMINIO_CORREO } from '@/configuracion/constantes';
import { cn } from '@/utilidades/cn';

interface PropiedadesCampoCorreoInstitucional extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value'
> {
  value: string;
  error?: boolean;
}

export const CampoCorreoInstitucional = forwardRef<
  HTMLInputElement,
  PropiedadesCampoCorreoInstitucional
>(
  (
    { value, error = false, className, 'aria-invalid': ariaInvalido, ...propiedades },
    referencia,
  ) => (
    <div
      className={cn(
        'flex h-9 w-full overflow-hidden rounded-md border border-input bg-transparent shadow-sm transition-colors duration-150 focus-within:ring-1 focus-within:ring-ring',
        (error || ariaInvalido) && 'border-destructive focus-within:ring-destructive',
      )}
    >
      <input
        {...propiedades}
        ref={referencia}
        value={value}
        aria-invalid={ariaInvalido ?? error}
        className={cn(
          'min-w-0 flex-1 bg-transparent px-3 py-1 text-base text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          className,
        )}
      />
      <span className="flex shrink-0 select-none items-center border-l border-border bg-muted px-2.5 text-xs text-muted-foreground sm:px-3">
        @{DOMINIO_CORREO}
      </span>
    </div>
  ),
);
CampoCorreoInstitucional.displayName = 'CampoCorreoInstitucional';
