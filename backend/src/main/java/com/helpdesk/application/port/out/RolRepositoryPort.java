package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Rol;
import java.util.List;
import java.util.Optional;

public interface RolRepositoryPort {
    Optional<Rol> findById(Long id);
    Optional<Rol> findByNombre(String nombre);
    List<Rol> findAll();
}

