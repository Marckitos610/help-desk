// Descarga blobs con nombres de archivo seguros y una URL temporal.
export function limpiarNombreArchivo(nombre: string): string {
  const nombreBase = nombre.split(/[\\/]/).pop() ?? '';
  const nombreSeguro = Array.from(nombreBase)
    .filter((caracter) => {
      const codigo = caracter.codePointAt(0) ?? 0;
      return codigo >= 0x20 && (codigo < 0x7f || codigo > 0x9f) && !'<>:"/\\|?*'.includes(caracter);
    })
    .join('')
    .trim()
    .replace(/[. ]+$/g, '');
  return nombreSeguro || 'archivo';
}

export function descargarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = limpiarNombreArchivo(nombre);
  enlace.hidden = true;
  document.body.append(enlace);

  try {
    enlace.click();
  } finally {
    enlace.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
