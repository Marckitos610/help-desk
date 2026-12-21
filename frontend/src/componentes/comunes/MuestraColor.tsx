// Muestra el color catalogado de una prioridad sin usarlo en otros elementos de interfaz.
interface PropiedadesMuestraColor {
  colorHex: string;
}

export function MuestraColor({ colorHex }: PropiedadesMuestraColor) {
  // Color proveniente del catálogo de prioridades.
  return (
    <span
      className="inline-block size-2 shrink-0 rounded-full border border-border"
      style={{ backgroundColor: colorHex }}
      aria-hidden="true"
    />
  );
}
