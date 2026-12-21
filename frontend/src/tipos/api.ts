// Tipos compartidos para respuestas estándar de la API v1.
export interface RespuestaPaginada<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface DetalleProblema {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  timestamp: string;
  errors?: Record<string, string>;
}
