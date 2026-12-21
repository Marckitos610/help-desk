// Gráficas diferidas del resumen global con tablas alternativas accesibles.
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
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
import type { ResumenTableroGlobal } from '@/tipos/tablero';

const CONFIGURACION_AREAS = {
  abiertas: { label: 'Abiertas', color: 'hsl(var(--chart-1))' },
  vencidas: { label: 'Vencidas', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

const CONFIGURACION_TENDENCIA = {
  recibidas: { label: 'Recibidas', color: 'hsl(var(--chart-1))' },
  resueltas: { label: 'Resueltas', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

const numero = new Intl.NumberFormat('es-MX');

interface PropiedadesGraficasTablero {
  resumen: ResumenTableroGlobal;
}

export function GraficasTablero({ resumen }: PropiedadesGraficasTablero) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Peticiones por área</CardTitle>
          <CardDescription>
            Comparación de peticiones abiertas y vencidas en cada área.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {resumen.porArea.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay datos de áreas para mostrar.</p>
          ) : (
            <ChartContainer
              config={CONFIGURACION_AREAS}
              className="min-h-[280px] w-full"
              aria-label="Gráfica de barras de peticiones abiertas y vencidas por área"
            >
              <BarChart
                accessibilityLayer
                data={resumen.porArea}
                margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
              >
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="areaNombre"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(valor: number) => numero.format(valor)}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="abiertas" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="vencidas" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          )}
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Ver datos en tabla
            </summary>
            {resumen.porArea.length === 0 ? (
              <p className="mt-3 text-muted-foreground">No hay datos disponibles.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">Peticiones abiertas y vencidas por área</caption>
                  <thead>
                    <tr className="border-b">
                      <th scope="col" className="p-2 font-medium">
                        Área
                      </th>
                      <th scope="col" className="p-2 text-right font-medium">
                        Abiertas
                      </th>
                      <th scope="col" className="p-2 text-right font-medium">
                        Vencidas
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumen.porArea.map((area) => (
                      <tr key={area.areaId} className="border-b last:border-0">
                        <th scope="row" className="p-2 font-normal">
                          {area.areaNombre}
                        </th>
                        <td className="p-2 text-right tabular-nums">
                          {numero.format(area.abiertas)}
                        </td>
                        <td className="p-2 text-right tabular-nums">
                          {numero.format(area.vencidas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tendencia de los últimos 14 días</CardTitle>
          <CardDescription>Comparación diaria de peticiones recibidas y resueltas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {resumen.tendencia.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay datos de tendencia para mostrar.</p>
          ) : (
            <ChartContainer
              config={CONFIGURACION_TENDENCIA}
              className="min-h-[280px] w-full"
              aria-label="Gráfica de líneas de peticiones recibidas y resueltas"
            >
              <LineChart
                accessibilityLayer
                data={resumen.tendencia}
                margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
              >
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="fecha"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(fecha: string) => {
                    const fechaLocal = aaaaMmDdAFecha(fecha);
                    return fechaLocal ? format(fechaLocal, 'd MMM', { locale: es }) : fecha;
                  }}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(valor: number) => numero.format(valor)}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="recibidas"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="resueltas"
                  stroke="hsl(var(--chart-2))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          )}
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Ver datos en tabla
            </summary>
            {resumen.tendencia.length === 0 ? (
              <p className="mt-3 text-muted-foreground">No hay datos disponibles.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">Peticiones recibidas y resueltas por día</caption>
                  <thead>
                    <tr className="border-b">
                      <th scope="col" className="p-2 font-medium">
                        Fecha
                      </th>
                      <th scope="col" className="p-2 text-right font-medium">
                        Recibidas
                      </th>
                      <th scope="col" className="p-2 text-right font-medium">
                        Resueltas
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumen.tendencia.map((dia) => {
                      const fechaLocal = aaaaMmDdAFecha(dia.fecha);
                      return (
                        <tr key={dia.fecha} className="border-b last:border-0">
                          <th scope="row" className="p-2 font-normal">
                            {fechaLocal
                              ? format(fechaLocal, 'd MMM yyyy', { locale: es })
                              : dia.fecha}
                          </th>
                          <td className="p-2 text-right tabular-nums">
                            {numero.format(dia.recibidas)}
                          </td>
                          <td className="p-2 text-right tabular-nums">
                            {numero.format(dia.resueltas)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </CardContent>
      </Card>
    </div>
  );
}
