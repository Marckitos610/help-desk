// Conversión entre fechas locales y cadenas de calendario sin desplazamientos de zona horaria.
export function aaaaMmDdAFecha(valor: string | undefined): Date | undefined {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return undefined;
  }
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) {
    return undefined;
  }
  return fecha;
}

export function fechaAAaaaMmDd(fecha: Date): string {
  const dosDigitos = (valor: number) => String(valor).padStart(2, '0');
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}
