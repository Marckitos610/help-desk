package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TipoIncidenciaJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.AreaJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TipoIncidenciaJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class TipoIncidenciaPersistenceAdapter implements TipoIncidenciaRepositoryPort {

    private final TipoIncidenciaJpaRepository repository;
    private final AreaJpaRepository areaRepository;
    private final CatalogoPersistenceMapper mapper;

    public TipoIncidenciaPersistenceAdapter(
            TipoIncidenciaJpaRepository repository,
            AreaJpaRepository areaRepository,
            CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.areaRepository = areaRepository;
        this.mapper = mapper;
    }

    @Override
    public Optional<TipoIncidencia> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public boolean existsByAreaIdAndNombreIgnoreCase(Long areaId, String nombre) {
        return repository.existsByAreaIdAndNombreIgnoreCase(areaId, nombre);
    }

    @Override
    public boolean existsByAreaIdAndNombreIgnoreCaseAndIdNot(Long areaId, String nombre, Long id) {
        return repository.existsByAreaIdAndNombreIgnoreCaseAndIdNot(areaId, nombre, id);
    }

    @Override
    public List<TipoIncidencia> findAll(Long areaId) {
        List<TipoIncidenciaJpaEntity> list = areaId != null
                ? repository.findAllByAreaIdOrderByNombreAsc(areaId)
                : repository.findAllByOrderByIdAsc();
        return list.stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<TipoIncidencia> findActivosByAreaId(Long areaId) {
        return repository.findAllByAreaIdAndActivoTrueOrderByNombreAsc(areaId)
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public TipoIncidencia save(TipoIncidencia tipo) {
        TipoIncidenciaJpaEntity entity = tipo.id() != null
                ? repository.findById(tipo.id()).orElseGet(TipoIncidenciaJpaEntity::new)
                : new TipoIncidenciaJpaEntity();
        entity.setArea(areaRepository.getReferenceById(tipo.areaId()));
        entity.setNombre(tipo.nombre());
        entity.setDescripcion(tipo.descripcion());
        entity.setActivo(tipo.activo());
        return mapper.toDomain(repository.save(entity));
    }
}

