package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.RolRepositoryPort;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.RolJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class RolPersistenceAdapter implements RolRepositoryPort {

    private final RolJpaRepository repository;
    private final CatalogoPersistenceMapper mapper;

    public RolPersistenceAdapter(RolJpaRepository repository, CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Optional<Rol> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<Rol> findByNombre(String nombre) {
        return repository.findByNombre(nombre).map(mapper::toDomain);
    }

    @Override
    public List<Rol> findAll() {
        return repository.findAll().stream().map(mapper::toDomain).toList();
    }
}

