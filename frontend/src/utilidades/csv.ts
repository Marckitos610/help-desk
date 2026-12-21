// Funciones propias para importar y exportar CSV sin dependencias adicionales.
function escaparCelda(valor: unknown): string {
  const texto = String(valor ?? '');
  const protegido = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return `"${protegido.replaceAll('"', '""')}"`;
}

export function crearCsv(filas: readonly (readonly unknown[])[]): string {
  return `\uFEFF${filas.map((fila) => fila.map(escaparCelda).join(',')).join('\r\n')}`;
}

export interface FilaCsv {
  numero: number;
  valores: Record<string, string>;
}

function contarSeparadores(linea: string, separador: string): number {
  let comillas = false;
  let cantidad = 0;
  for (let indice = 0; indice < linea.length; indice += 1) {
    if (linea[indice] === '"') {
      if (comillas && linea[indice + 1] === '"') indice += 1;
      else comillas = !comillas;
    } else if (!comillas && linea[indice] === separador) cantidad += 1;
  }
  return cantidad;
}

function leerRegistros(texto: string, separador: string): string[][] {
  const registros: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let entreComillas = false;
  for (let indice = 0; indice < texto.length; indice += 1) {
    const caracter = texto[indice];
    if (caracter === '"') {
      if (entreComillas && texto[indice + 1] === '"') {
        campo += '"';
        indice += 1;
      } else entreComillas = !entreComillas;
    } else if (!entreComillas && caracter === separador) {
      fila.push(campo);
      campo = '';
    } else if (!entreComillas && (caracter === '\n' || caracter === '\r')) {
      if (caracter === '\r' && texto[indice + 1] === '\n') indice += 1;
      fila.push(campo);
      if (fila.some((valor) => valor.trim() !== '')) registros.push(fila);
      fila = [];
      campo = '';
    } else campo += caracter;
  }
  fila.push(campo);
  if (fila.some((valor) => valor.trim() !== '')) registros.push(fila);
  if (entreComillas) throw new Error('Hay un campo con comillas sin cerrar.');
  return registros;
}

export function leerCsv(textoOriginal: string): FilaCsv[] {
  const texto = textoOriginal.replace(/^\uFEFF/, '');
  const primeraLinea = texto.split(/\r?\n/, 1)[0] ?? '';
  const separador =
    contarSeparadores(primeraLinea, ';') > contarSeparadores(primeraLinea, ',') ? ';' : ',';
  const [encabezadosOriginales, ...registros] = leerRegistros(texto, separador);
  if (!encabezadosOriginales) return [];
  const encabezados = encabezadosOriginales.map((valor) =>
    valor.trim().toLocaleLowerCase().replace(/\s+/g, ''),
  );
  if (new Set(encabezados).size !== encabezados.length) {
    throw new Error('El archivo contiene encabezados duplicados.');
  }
  return registros.map((registro, indice) => ({
    numero: indice + 2,
    valores: Object.fromEntries(
      encabezados.map((encabezado, posicion) => [encabezado, (registro[posicion] ?? '').trim()]),
    ),
  }));
}
