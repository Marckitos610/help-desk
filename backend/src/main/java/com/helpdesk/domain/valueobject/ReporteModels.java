package com.helpdesk.domain.valueobject;

import java.time.LocalDate;
import java.util.List;

public final class ReporteModels {

    private ReporteModels() {
    }

    public enum FormatoExportacion {
        CSV, XLSX, PDF
    }

    public record FiltroReporte(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            Long areaId,
            Long tipoIncidenciaId,
            Long responsableId
    ) {
    }

    public record ResumenIndicadores(
            long recibidas,
            long atendidas,
            long pendientes,
            long vencidas,
            long tiempoPromedioPrimeraRespuestaMinutos,
            long tiempoPromedioResolucionMinutos,
            double promedioSatisfaccion
    ) {
    }

    public record AreaIndicador(String area, long total, long vencidas) {
    }

    public record TopIncidenciaIndicador(String tipo, String area, long total) {
    }

    public record CargaResponsableIndicador(String usuario, long asignados, long resueltos) {
    }

    public record IndicadoresReporte(
            ResumenIndicadores resumen,
            List<AreaIndicador> porArea,
            List<TopIncidenciaIndicador> topIncidencias,
            List<CargaResponsableIndicador> cargaPorResponsable
    ) {
    }
}

