package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Prioridad;
import java.util.List;
import java.util.Optional;

public interface PrioridadRepositoryPort {
    Optional<Prioridad> findById(Long id);
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
    List<Prioridad> findAll();
    List<Prioridad> findAllActivas();
    Prioridad save(Prioridad prioridad);
}

