package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.TipoIncidencia;
import java.util.List;

public interface CatalogoUseCase {

    List<Area> listarAreasActivas();

    List<TipoIncidencia> listarTiposIncidenciaActivosPorArea(Long areaId);

    List<Prioridad> listarPrioridadesActivas();
}

