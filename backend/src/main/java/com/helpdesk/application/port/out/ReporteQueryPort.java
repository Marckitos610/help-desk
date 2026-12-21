package com.helpdesk.application.port.out;

import com.helpdesk.domain.valueobject.ReporteModels.FiltroReporte;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;

public interface ReporteQueryPort {
    IndicadoresReporte calcularIndicadores(FiltroReporte filtro);
}

