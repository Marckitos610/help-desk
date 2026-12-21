package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Area;
import java.util.List;
import java.util.Optional;

public interface AreaRepositoryPort {
    Optional<Area> findById(Long id);
    boolean existsByNombreIgnoreCase(String nombre);
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
    List<Area> findAll();
    List<Area> findAllActivas();
    Area save(Area area);
}

