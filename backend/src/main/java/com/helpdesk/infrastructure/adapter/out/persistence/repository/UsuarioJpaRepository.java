package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.UsuarioJpaEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioJpaRepository extends JpaRepository<UsuarioJpaEntity, Long> {
    Optional<UsuarioJpaEntity> findByCorreo(String correo);
    boolean existsByCorreo(String correo);
    boolean existsByCorreoAndIdNot(String correo, Long id);
    List<UsuarioJpaEntity> findAllByOrderByIdAsc();
    List<UsuarioJpaEntity> findAllByAreaIdAndActivoTrue(Long areaId);
}

