package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.domain.model.Area;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.AreaJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.AreaJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class AreaPersistenceAdapter implements AreaRepositoryPort {

    private final AreaJpaRepository repository;
    private final CatalogoPersistenceMapper mapper;

    public AreaPersistenceAdapter(AreaJpaRepository repository, CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Optional<Area> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public boolean existsByNombreIgnoreCase(String nombre) {
        return repository.existsByNombreIgnoreCase(nombre);
    }

    @Override
    public boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id) {
        return repository.existsByNombreIgnoreCaseAndIdNot(nombre, id);
    }

    @Override
    public List<Area> findAll() {
        return repository.findAllByOrderByIdAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<Area> findAllActivas() {
        return repository.findAllByActivoTrueOrderByNombreAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public Area save(Area area) {
        AreaJpaEntity entity = area.id() != null
                ? repository.findById(area.id()).orElseGet(AreaJpaEntity::new)
                : new AreaJpaEntity();
        entity.setNombre(area.nombre());
        entity.setDescripcion(area.descripcion());
        entity.setActivo(area.activo());
        entity.setCreatedAt(area.createdAt());
        return mapper.toDomain(repository.save(entity));
    }
}

