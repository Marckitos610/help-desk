package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.PrioridadJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrioridadJpaRepository extends JpaRepository<PrioridadJpaEntity, Long> {
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
    List<PrioridadJpaEntity> findAllByOrderByNivelOrdenAsc();
    List<PrioridadJpaEntity> findAllByActivoTrueOrderByNivelOrdenAsc();
}

