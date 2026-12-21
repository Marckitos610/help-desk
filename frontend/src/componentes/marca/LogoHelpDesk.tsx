// Marca gráfica de Help Desk, con una variante horizontal que incluye el nombre.
interface PropiedadesLogoHelpDesk {
  size?: number;
  conTexto?: boolean;
}

export function LogoHelpDesk({ size = 32, conTexto = false }: PropiedadesLogoHelpDesk) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role="img"
        aria-hidden={conTexto}
        className="shrink-0"
      >
        <title>Help Desk</title>
        <path d="M32 32 C30 20 40 8 54 10 C56 24 44 34 32 32 Z" fill="var(--logo-claro)" />
        <path
          d="M32 32 C30 20 40 8 54 10 C56 24 44 34 32 32 Z"
          fill="var(--logo-oscuro)"
          transform="rotate(180 32 32)"
        />
      </svg>
      {conTexto ? (
        <span className="truncate text-sm font-semibold leading-none tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
          Help Desk
        </span>
      ) : null}
    </span>
  );
}
