package com.helpdesk.application.service;

import com.helpdesk.application.port.in.CatalogoUseCase;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.TipoIncidencia;
import java.util.List;

public class CatalogoService implements CatalogoUseCase {

    private final AreaRepositoryPort areaRepository;
    private final TipoIncidenciaRepositoryPort tipoIncidenciaRepository;
    private final PrioridadRepositoryPort prioridadRepository;

    public CatalogoService(
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository) {
        this.areaRepository = areaRepository;
        this.tipoIncidenciaRepository = tipoIncidenciaRepository;
        this.prioridadRepository = prioridadRepository;
    }

    @Override
    public List<Area> listarAreasActivas() {
        return areaRepository.findAllActivas();
    }

    @Override
    public List<TipoIncidencia> listarTiposIncidenciaActivosPorArea(Long areaId) {
        areaRepository.findById(areaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Área no encontrada con id: " + areaId));
        return tipoIncidenciaRepository.findActivosByAreaId(areaId);
    }

    @Override
    public List<Prioridad> listarPrioridadesActivas() {
        return prioridadRepository.findAllActivas();
    }
}

