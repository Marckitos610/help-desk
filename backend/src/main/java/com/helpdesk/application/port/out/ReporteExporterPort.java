package com.helpdesk.application.port.out;

import com.helpdesk.domain.valueobject.ReporteModels.FormatoExportacion;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;

public interface ReporteExporterPort {
    byte[] export(IndicadoresReporte indicadores, FormatoExportacion formato);
}

