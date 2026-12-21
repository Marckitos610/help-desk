// Tarjeta central que contiene únicamente el formulario de inicio de sesión.
import { Card, CardContent } from '@/componentes/ui/card';
import { FormularioInicioSesion } from '@/paginas/InicioSesion/componentes/FormularioInicioSesion';

export function TarjetaInicioSesion() {
  return (
    <Card className="w-full max-w-md overflow-hidden border-border bg-card/80 shadow-sm backdrop-blur-sm">
      <CardContent className="p-6 sm:p-8">
        <FormularioInicioSesion />
      </CardContent>
    </Card>
  );
}
