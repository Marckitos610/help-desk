// Gráficas diferidas del módulo de reportes con alternativas tabulares accesibles.
import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/componentes/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { aaaaMmDdAFecha } from '@/utilidades/fechas';
import type {
  AgrupacionReporte,
  CargaResponsableReporte,
  FrecuentesReporte,
  PuntoSerieReporte,
  SatisfaccionReporte,
} from '@/tipos/reportes';

const numero = new Intl.NumberFormat('es-MX');
const CONFIGURACION_SERIE = {
  recibidas: { label: 'Recibidas', color: 'hsl(var(--chart-1))' },
  atendidas: { label: 'Atendidas', color: 'hsl(var(--chart-2))' },
  vencidas: { label: 'Vencidas', color: 'hsl(var(--chart-3))' },
} satisfies ChartConfig;
const CONFIGURACION_FRECUENTES = {
  total: { label: 'Peticiones', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig;
const CONFIGURACION_CARGA = {
  asignadas: { label: 'Asignadas', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig;
const CONFIGURACION_SATISFACCION = {
  total: { label: 'Evaluaciones', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig;

function TablaAlternativa({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Ver datos en tabla
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{titulo}</caption>
          {children}
        </table>
      </div>
    </details>
  );
}

function TooltipNumero() {
  return (
    <ChartTooltip
      content={
        <ChartTooltipContent
          formatter={(valor, nombre) => (
            <span className="flex items-center justify-between gap-4">
              <span>{nombre}</span>
              <span className="font-mono tabular-nums">{numero.format(Number(valor))}</span>
            </span>
          )}
        />
      }
    />
  );
}

function formatearPeriodo(periodo: string, agrupacion: AgrupacionReporte): string {
  const fecha = aaaaMmDdAFecha(periodo);
  if (!fecha) {
    return periodo;
  }
  return format(fecha, agrupacion === 'MES' ? 'MMM yy' : 'd MMM', { locale: es });
}

export function GraficaTendencia({
  datos,
  agrupacion,
}: {
  datos: PuntoSerieReporte[];
  agrupacion: AgrupacionReporte;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tendencia de peticiones</CardTitle>
        <CardDescription>
          Comparación de peticiones recibidas, atendidas y vencidas durante el periodo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {datos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay datos para el periodo seleccionado.
          </p>
        ) : (
          <ChartContainer
            config={CONFIGURACION_SERIE}
            className="aspect-auto h-[220px] w-full sm:h-[260px]"
            aria-label="Gráfica de líneas de peticiones por periodo"
          >
            <LineChart data={datos} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="periodo"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(periodo: string) => formatearPeriodo(periodo, agrupacion)}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tickFormatter={(valor: number) => numero.format(valor)}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <TooltipNumero />
              <ChartLegend content={<ChartLegendContent />} />
              <Line
                dataKey="recibidas"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                dataKey="atendidas"
                stroke="hsl(var(--chart-2))"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                dataKey="vencidas"
                stroke="hsl(var(--chart-3))"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        )}
        <TablaAlternativa titulo="Peticiones recibidas, atendidas y vencidas por periodo">
          <thead>
            <tr className="border-b">
              <th scope="col" className="p-2 font-medium">
                Periodo
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Recibidas
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Atendidas
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Vencidas
              </th>
            </tr>
          </thead>
          <tbody>
            {datos.map((punto) => (
              <tr key={punto.periodo} className="border-b last:border-0">
                <th scope="row" className="p-2 font-normal">
                  {formatearPeriodo(punto.periodo, agrupacion)}
                </th>
                <td className="p-2 text-right tabular-nums">{numero.format(punto.recibidas)}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(punto.atendidas)}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(punto.vencidas)}</td>
              </tr>
            ))}
          </tbody>
        </TablaAlternativa>
      </CardContent>
    </Card>
  );
}

function GraficaFrecuencias({
  titulo,
  datos,
  nombreCampo,
  filas,
}: {
  titulo: string;
  datos: { nombre: string; total: number }[];
  nombreCampo: string;
  filas: ReactNode;
}) {
  const barras = [...datos]
    .sort((primero, segundo) => segundo.total - primero.total)
    .slice(0, 6)
    .map((dato) => ({ ...dato, etiqueta: dato.nombre }));
  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-semibold">{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {datos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay datos para el periodo seleccionado.
          </p>
        ) : (
          <ChartContainer
            config={CONFIGURACION_FRECUENTES}
            className="aspect-auto h-[220px] w-full sm:h-[260px]"
            aria-label={`Gráfica de barras horizontales: ${titulo}`}
          >
            <BarChart
              layout="vertical"
              data={barras}
              margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
              <XAxis
                type="number"
                allowDecimals={false}
                tickFormatter={(valor: number) => numero.format(valor)}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                type="category"
                dataKey="etiqueta"
                width={130}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                tickFormatter={(valor: string) =>
                  valor.length > 18 ? `${valor.slice(0, 17)}…` : valor
                }
              />
              <TooltipNumero />
              <Bar dataKey="total" fill="hsl(var(--chart-1))" barSize={14} radius={[0, 4, 4, 0]}>
                <LabelList dataKey="total" position="right" className="fill-foreground text-xs" />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
        <TablaAlternativa titulo={titulo}>
          <thead>
            <tr className="border-b">
              <th scope="col" className="p-2 font-medium">
                {nombreCampo}
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Peticiones
              </th>
            </tr>
          </thead>
          <tbody>{filas}</tbody>
        </TablaAlternativa>
      </CardContent>
    </Card>
  );
}

export function GraficasFrecuentes({ datos }: { datos: FrecuentesReporte }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <GraficaFrecuencias
        titulo="Peticiones por área"
        datos={datos.porArea}
        nombreCampo="Área"
        filas={datos.porArea.map((area) => (
          <tr key={area.nombre} className="border-b last:border-0">
            <th scope="row" className="p-2 font-normal">
              {area.nombre}
            </th>
            <td className="p-2 text-right tabular-nums">{numero.format(area.total)}</td>
          </tr>
        ))}
      />
      <GraficaFrecuencias
        titulo="Peticiones por tipo"
        datos={datos.porTipo.map((tipo) => ({ nombre: tipo.nombre, total: tipo.total }))}
        nombreCampo="Tipo y área"
        filas={datos.porTipo.map((tipo) => (
          <tr key={`${tipo.areaNombre}-${tipo.nombre}`} className="border-b last:border-0">
            <th scope="row" className="p-2 font-normal">
              {tipo.nombre} · {tipo.areaNombre}
            </th>
            <td className="p-2 text-right tabular-nums">{numero.format(tipo.total)}</td>
          </tr>
        ))}
      />
    </div>
  );
}

export function GraficaCargaResponsables({ datos }: { datos: CargaResponsableReporte[] }) {
  const barras = [...datos]
    .sort((primero, segundo) => segundo.asignadas - primero.asignadas)
    .slice(0, 6);
  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-semibold">Distribución de la carga</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {datos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay datos para el periodo seleccionado.
          </p>
        ) : (
          <ChartContainer
            config={CONFIGURACION_CARGA}
            className="aspect-auto h-[220px] w-full sm:h-[260px]"
            aria-label="Gráfica compacta de peticiones asignadas por responsable"
          >
            <BarChart
              layout="vertical"
              data={barras}
              margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
              <XAxis
                type="number"
                allowDecimals={false}
                tickFormatter={(valor: number) => numero.format(valor)}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                type="category"
                dataKey="responsableNombre"
                width={130}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <TooltipNumero />
              <Bar
                dataKey="asignadas"
                name="Asignadas"
                fill="hsl(var(--chart-1))"
                barSize={14}
                radius={[0, 4, 4, 0]}
              >
                <LabelList
                  dataKey="asignadas"
                  position="right"
                  className="fill-foreground text-xs"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
        <TablaAlternativa titulo="Carga de peticiones por responsable">
          <thead>
            <tr className="border-b">
              <th scope="col" className="p-2 font-medium">
                Responsable
              </th>
              <th scope="col" className="p-2 font-medium">
                Área
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Asignadas
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                En proceso
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Resueltas
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Vencidas
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Resolución promedio (h)
              </th>
            </tr>
          </thead>
          <tbody>
            {datos.map((registro) => (
              <tr
                key={`${registro.areaNombre}-${registro.responsableNombre}`}
                className="border-b last:border-0"
              >
                <th scope="row" className="p-2 font-normal">
                  {registro.responsableNombre}
                </th>
                <td className="p-2">{registro.areaNombre}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(registro.asignadas)}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(registro.enProceso)}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(registro.resueltas)}</td>
                <td className="p-2 text-right tabular-nums">{numero.format(registro.vencidas)}</td>
                <td className="p-2 text-right tabular-nums">
                  {numero.format(registro.tiempoResolucionPromedioHoras)}
                </td>
              </tr>
            ))}
          </tbody>
        </TablaAlternativa>
      </CardContent>
    </Card>
  );
}

export function GraficaSatisfaccion({ datos }: { datos: SatisfaccionReporte }) {
  const barras = Object.entries(datos.distribucion).map(([calificacion, total]) => ({
    calificacion,
    total,
  }));
  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-semibold">Distribución de calificaciones</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {barras.every((barra) => barra.total === 0) ? (
          <p className="text-sm text-muted-foreground">
            No hay datos para el periodo seleccionado.
          </p>
        ) : (
          <ChartContainer
            config={CONFIGURACION_SATISFACCION}
            className="aspect-auto h-[220px] w-full sm:h-[260px]"
            aria-label="Gráfica de barras de distribución de calificaciones"
          >
            <BarChart data={barras} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="calificacion" tickLine={false} axisLine={false} />
              <YAxis
                allowDecimals={false}
                tickFormatter={(valor: number) => numero.format(valor)}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <TooltipNumero />
              <Bar dataKey="total" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        )}
        <TablaAlternativa titulo="Cantidad de evaluaciones por calificación">
          <thead>
            <tr className="border-b">
              <th scope="col" className="p-2 font-medium">
                Calificación
              </th>
              <th scope="col" className="p-2 text-right font-medium">
                Evaluaciones
              </th>
            </tr>
          </thead>
          <tbody>
            {barras.map((barra) => (
              <tr key={barra.calificacion} className="border-b last:border-0">
                <th scope="row" className="p-2 font-normal">
                  {barra.calificacion} de 5
                </th>
                <td className="p-2 text-right tabular-nums">{numero.format(barra.total)}</td>
              </tr>
            ))}
          </tbody>
        </TablaAlternativa>
      </CardContent>
    </Card>
  );
}
