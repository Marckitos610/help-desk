// Componente raíz que provee autenticación, enrutamiento y notificaciones globales.
import { RouterProvider } from 'react-router/dom';
import { Toaster } from '@/componentes/ui/sonner';
import { ProveedorAutenticacion } from '@/contextos/ContextoAutenticacion';
import { enrutador } from '@/rutas/enrutador';

export function App() {
  return (
    <ProveedorAutenticacion>
      <RouterProvider router={enrutador} />
      <Toaster position="top-right" />
    </ProveedorAutenticacion>
  );
}
