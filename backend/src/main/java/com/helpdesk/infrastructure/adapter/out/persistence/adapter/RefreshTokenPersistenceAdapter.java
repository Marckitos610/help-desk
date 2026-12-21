package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.RefreshTokenRepositoryPort;
import com.helpdesk.domain.model.RefreshToken;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.RefreshTokenJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.RefreshTokenJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import java.util.Optional;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class RefreshTokenPersistenceAdapter implements RefreshTokenRepositoryPort {

    private final RefreshTokenJpaRepository repository;
    private final UsuarioJpaRepository usuarioRepository;
    private final CatalogoPersistenceMapper mapper;

    public RefreshTokenPersistenceAdapter(
            RefreshTokenJpaRepository repository,
            UsuarioJpaRepository usuarioRepository,
            CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.mapper = mapper;
    }

    @Override
    public Optional<RefreshToken> findByTokenHash(String tokenHash) {
        return repository.findByTokenHash(tokenHash).map(mapper::toDomain);
    }

    @Override
    public RefreshToken save(RefreshToken refreshToken) {
        RefreshTokenJpaEntity entity = refreshToken.id() != null
                ? repository.findById(refreshToken.id()).orElseGet(RefreshTokenJpaEntity::new)
                : new RefreshTokenJpaEntity();
        entity.setUsuario(usuarioRepository.getReferenceById(refreshToken.usuarioId()));
        entity.setTokenHash(refreshToken.tokenHash());
        entity.setExpiraEn(refreshToken.expiraEn());
        entity.setRevocado(refreshToken.revocado());
        entity.setCreatedAt(refreshToken.createdAt());
        return mapper.toDomain(repository.save(entity));
    }

    @Override
    @Transactional
    public void revokeAllByUsuarioId(Long usuarioId) {
        repository.revokeAllByUsuarioId(usuarioId);
    }
}

