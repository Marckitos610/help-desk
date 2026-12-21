package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TipoIncidenciaJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TipoIncidenciaJpaRepository extends JpaRepository<TipoIncidenciaJpaEntity, Long> {
    boolean existsByAreaIdAndNombreIgnoreCase(Long areaId, String nombre);
    boolean existsByAreaIdAndNombreIgnoreCaseAndIdNot(Long areaId, String nombre, Long id);
    List<TipoIncidenciaJpaEntity> findAllByOrderByIdAsc();
    List<TipoIncidenciaJpaEntity> findAllByAreaIdOrderByNombreAsc(Long areaId);
    List<TipoIncidenciaJpaEntity> findAllByAreaIdAndActivoTrueOrderByNombreAsc(Long areaId);
}

