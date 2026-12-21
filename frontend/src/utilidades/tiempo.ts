// Presenta minutos en horas y minutos sin asumir si el contrato usa tiempo natural o hábil.
export function formatearDuracion(minutos: number): string {
  // Pendiente de confirmar con backend si son minutos naturales u hábiles.
  const horas = Math.floor(minutos / 60);
  const minutosRestantes = minutos % 60;

  if (horas === 0) {
    return `${minutos} min`;
  }
  if (minutosRestantes === 0) {
    return `${horas} h`;
  }
  return `${horas} h ${minutosRestantes} min`;
}
