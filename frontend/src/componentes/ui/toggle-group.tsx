// Contenedor compacto para grupos de controles alternadores en barra de herramientas.
import * as React from 'react';
import { cn } from '@/utilidades/cn';

const ToggleGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="group"
      className={cn(
        'inline-flex h-9 shrink-0 items-center rounded-md border border-border bg-card p-0.5',
        className,
      )}
      {...props}
    />
  ),
);
ToggleGroup.displayName = 'ToggleGroup';

export { ToggleGroup };
