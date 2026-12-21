// Pie de página para la vista de inicio de sesión.
export function PieInicioSesion() {
  const anioActual = new Date().getFullYear();

  return (
    <footer className="relative z-10 px-6 py-6 text-center text-xs text-muted-foreground">
      <p>© {anioActual} Help Desk</p>
      <p className="mt-1">Gestión de solicitudes de soporte técnico</p>
    </footer>
  );
}
