// Permite editar la descripción de un rol sin exponer controles de permisos.
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/componentes/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { useActualizarRol } from '@/ganchos/administracion/useActualizarRol';
import { normalizarError } from '@/servicios/clienteHttp';
import type { RolAdmin } from '@/tipos/catalogos';

const esquema = z.object({ descripcion: z.string().trim().max(255) });
type DatosFormulario = z.infer<typeof esquema>;

interface PropiedadesDialogoDescripcionRol {
  rol: RolAdmin | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DialogoDescripcionRol({
  rol,
  open,
  onOpenChange,
}: PropiedadesDialogoDescripcionRol) {
  const actualizarRol = useActualizarRol();
  const formulario = useForm<DatosFormulario>({
    resolver: zodResolver(esquema),
    defaultValues: { descripcion: '' },
  });
  const descripcion = useWatch({ control: formulario.control, name: 'descripcion' }) ?? '';

  useEffect(() => {
    formulario.reset({ descripcion: rol?.descripcion ?? '' });
  }, [formulario, rol, open]);

  async function guardar(datos: DatosFormulario): Promise<void> {
    if (!rol) return;
    try {
      await actualizarRol.mutateAsync({ id: rol.id, descripcion: datos.descripcion });
      toast.success('Descripción del rol actualizada');
      onOpenChange(false);
    } catch (error: unknown) {
      toast.error(normalizarError(error).mensaje);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar descripción</DialogTitle>
          <DialogDescription>{rol?.nombre}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={formulario.handleSubmit(guardar)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="rol-descripcion">Descripción</Label>
            <Input
              id="rol-descripcion"
              maxLength={255}
              aria-invalid={Boolean(formulario.formState.errors.descripcion)}
              aria-describedby={
                formulario.formState.errors.descripcion ? 'rol-descripcion-error' : undefined
              }
              {...formulario.register('descripcion')}
            />
            {formulario.formState.errors.descripcion ? (
              <p id="rol-descripcion-error" className="text-sm text-destructive">
                {formulario.formState.errors.descripcion.message}
              </p>
            ) : null}
            <p className="text-right text-xs text-muted-foreground">{descripcion.length}/255</p>
          </div>
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            Los permisos de cada rol los define el sistema.
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={actualizarRol.isPending}>
              {actualizarRol.isPending ? 'Guardando…' : 'Guardar descripción'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
