package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.TipoIncidencia;
import java.util.List;
import java.util.Optional;

public interface TipoIncidenciaRepositoryPort {
    Optional<TipoIncidencia> findById(Long id);
    boolean existsByAreaIdAndNombreIgnoreCase(Long areaId, String nombre);
    boolean existsByAreaIdAndNombreIgnoreCaseAndIdNot(Long areaId, String nombre, Long id);
    List<TipoIncidencia> findAll(Long areaId);
    List<TipoIncidencia> findActivosByAreaId(Long areaId);
    TipoIncidencia save(TipoIncidencia tipoIncidencia);
}

