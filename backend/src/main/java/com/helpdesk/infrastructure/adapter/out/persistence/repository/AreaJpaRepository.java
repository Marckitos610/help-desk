package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.AreaJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AreaJpaRepository extends JpaRepository<AreaJpaEntity, Long> {
    boolean existsByNombreIgnoreCase(String nombre);
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
    List<AreaJpaEntity> findAllByActivoTrueOrderByNombreAsc();
    List<AreaJpaEntity> findAllByOrderByIdAsc();
}

