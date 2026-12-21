// Acceso compacto a la bandeja cuando hay solicitudes cerca de su fecha objetivo.
import { Link } from 'react-router';
import { useAlertasVencimiento } from '@/ganchos/peticiones/useAlertasVencimiento';
import { useAutenticacion } from '@/hooks/useAutenticacion';

export function AlertaVencimientoCompacta() {
  const { usuario } = useAutenticacion();
  const puedeVer = Boolean(usuario && (usuario.rol.esAreaOperativa || usuario.rol.alcanceGlobal));
  const consulta = useAlertasVencimiento(puedeVer);
  const resumen = consulta.data;
  if (!puedeVer || !resumen || (resumen.vencidas === 0 && resumen.porVencer === 0)) return null;

  const texto = `${resumen.vencidas} peticiones vencidas · ${resumen.porVencer} por vencer`;
  return (
    <Link
      to="/bandeja?soloAlertasVencimiento=true"
      aria-label={`${texto}. Abrir bandeja filtrada.`}
      className="hidden whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
    >
      {texto}
    </Link>
  );
}
