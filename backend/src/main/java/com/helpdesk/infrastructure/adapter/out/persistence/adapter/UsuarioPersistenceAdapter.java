package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.UsuarioJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.AreaJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.RolJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioPersistenceAdapter implements UsuarioRepositoryPort {

    private final UsuarioJpaRepository repository;
    private final RolJpaRepository rolRepository;
    private final AreaJpaRepository areaRepository;
    private final CatalogoPersistenceMapper mapper;

    public UsuarioPersistenceAdapter(
            UsuarioJpaRepository repository,
            RolJpaRepository rolRepository,
            AreaJpaRepository areaRepository,
            CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.rolRepository = rolRepository;
        this.areaRepository = areaRepository;
        this.mapper = mapper;
    }

    @Override
    public Optional<Usuario> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<Usuario> findByCorreo(String correo) {
        return repository.findByCorreo(correo).map(mapper::toDomain);
    }

    @Override
    public boolean existsByCorreo(String correo) {
        return repository.existsByCorreo(correo);
    }

    @Override
    public boolean existsByCorreoAndIdNot(String correo, Long id) {
        return repository.existsByCorreoAndIdNot(correo, id);
    }

    @Override
    public List<Usuario> findAll() {
        return repository.findAllByOrderByIdAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<Usuario> findActivosByAreaId(Long areaId) {
        return repository.findAllByAreaIdAndActivoTrue(areaId).stream().map(mapper::toDomain).toList();
    }

    @Override
    public Usuario save(Usuario usuario) {
        UsuarioJpaEntity entity = usuario.id() != null
                ? repository.findById(usuario.id()).orElseGet(UsuarioJpaEntity::new)
                : new UsuarioJpaEntity();
        entity.setNombreCompleto(usuario.nombreCompleto());
        entity.setCorreo(usuario.correo());
        entity.setPasswordHash(usuario.passwordHash());
        entity.setDescripcion(usuario.descripcion());
        entity.setRol(rolRepository.getReferenceById(usuario.rol().id()));
        entity.setArea(usuario.area() != null ? areaRepository.getReferenceById(usuario.area().id()) : null);
        entity.setActivo(usuario.activo());
        entity.setCreatedAt(usuario.createdAt());
        return mapper.toDomain(repository.save(entity));
    }
}

