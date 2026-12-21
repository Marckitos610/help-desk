package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Usuario;
import java.util.List;
import java.util.Optional;

public interface UsuarioRepositoryPort {
    Optional<Usuario> findById(Long id);
    Optional<Usuario> findByCorreo(String correo);
    boolean existsByCorreo(String correo);
    boolean existsByCorreoAndIdNot(String correo, Long id);
    List<Usuario> findAll();
    List<Usuario> findActivosByAreaId(Long areaId);
    Usuario save(Usuario usuario);
}

