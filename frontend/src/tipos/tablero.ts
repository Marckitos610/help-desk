// Tipos del resumen del tablero y de sus secciones opcionales por perfil.
import type { EstadoPeticion, PeticionResumen } from '@/tipos/peticiones';

export interface ResumenTableroSolicitante {
  enCurso: number;
  porConfirmar: number;
  porEvaluar: number;
  resueltasMes: number;
  recientes: PeticionResumen[];
}

export interface ResumenTableroArea {
  areaNombre: string;
  porEstado: Partial<Record<EstadoPeticion, number>>;
  sinAsignar: number;
  asignadasAMi: number;
  proximasAVencer: number;
  vencidas: number;
  resueltasHoy: number;
  urgentes: PeticionResumen[];
}

export interface ResumenTableroGlobal {
  totalAbiertas: number;
  vencidas: number;
  cumplimientoMes: number;
  tiempoPromedioResolucionHoras: number;
  satisfaccionPromedio: number;
  porArea: {
    areaId: number;
    areaNombre: string;
    abiertas: number;
    vencidas: number;
  }[];
  tendencia: {
    fecha: string;
    recibidas: number;
    resueltas: number;
  }[];
}

export interface ResumenTablero {
  solicitante?: ResumenTableroSolicitante;
  area?: ResumenTableroArea;
  global?: ResumenTableroGlobal;
}
