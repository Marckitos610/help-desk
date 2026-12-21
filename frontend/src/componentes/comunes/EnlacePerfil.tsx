// Enlace reutilizable a un perfil público con avatar e identificación corta.
import { Avatar, AvatarFallback, AvatarImage } from '@/componentes/ui/avatar';
import { Link } from 'react-router';
import { nombreCortoPersona, obtenerIniciales } from '@/utilidades/usuario';

interface PersonaEnlazable {
  id?: number;
  nombres?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string | null;
  nombreCompleto: string;
}

interface PropiedadesEnlacePerfil {
  persona: PersonaEnlazable;
  foto?: string | null;
  complemento?: string;
  className?: string;
  id?: string;
  role?: 'option';
  ariaSelected?: boolean;
  onMouseEnter?: () => void;
  onClick?: () => void;
  tabIndex?: number;
}

export function EnlacePerfil({
  persona,
  foto,
  complemento,
  className,
  id,
  role,
  ariaSelected,
  onMouseEnter,
  onClick,
  tabIndex,
}: PropiedadesEnlacePerfil) {
  const contenido = (
    <>
      <Avatar className="size-7 shrink-0">
        {foto ? <AvatarImage src={foto} alt="" /> : null}
        <AvatarFallback className="bg-secondary text-[0.65rem] text-secondary-foreground">
          {obtenerIniciales(persona.nombreCompleto)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 truncate">{nombreCortoPersona(persona)}</span>
      {complemento ? (
        <span className="truncate text-xs text-muted-foreground">{complemento}</span>
      ) : null}
    </>
  );
  const clases = `inline-flex min-w-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ''}`;
  if (!persona.id)
    return (
      <span
        id={id}
        role={role}
        aria-selected={ariaSelected}
        onMouseEnter={onMouseEnter}
        tabIndex={tabIndex}
        className={clases}
      >
        {contenido}
      </span>
    );
  return (
    <Link
      id={id}
      role={role}
      aria-selected={ariaSelected}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      tabIndex={tabIndex}
      to={`/usuarios/${persona.id}/perfil`}
      className={clases}
      aria-label={`Ver perfil de ${persona.nombreCompleto}`}
    >
      {contenido}
    </Link>
  );
}
