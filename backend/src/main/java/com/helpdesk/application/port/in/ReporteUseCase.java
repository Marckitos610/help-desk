package com.helpdesk.application.port.in;

import com.helpdesk.domain.valueobject.ReporteModels.FiltroReporte;
import com.helpdesk.domain.valueobject.ReporteModels.FormatoExportacion;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;

public interface ReporteUseCase {

    IndicadoresReporte obtenerIndicadores(Long usuarioId, FiltroReporte filtro);

    ExportedReport exportarReporte(Long usuarioId, FiltroReporte filtro, FormatoExportacion formato);

    record ExportedReport(
            byte[] content,
            String filename,
            String contentType
    ) {
    }
}

