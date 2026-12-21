// Confirmación modal reutilizable para acciones que modifican el estado de un registro.
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/componentes/ui/alert-dialog';
import { Button } from '@/componentes/ui/button';

interface PropiedadesDialogoConfirmacion {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  varianteDestructiva?: boolean;
  cargando?: boolean;
  onConfirmar: () => void;
}

export function DialogoConfirmacion({
  open,
  onOpenChange,
  titulo,
  descripcion,
  textoConfirmar,
  varianteDestructiva = false,
  cargando = false,
  onConfirmar,
}: PropiedadesDialogoConfirmacion) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cargando}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant={varianteDestructiva ? 'destructive' : 'default'}
            disabled={cargando}
            onClick={onConfirmar}
          >
            {cargando ? 'Guardando…' : textoConfirmar}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
