package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.NotificacionJpaEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificacionJpaRepository extends JpaRepository<NotificacionJpaEntity, Long> {
    List<NotificacionJpaEntity> findAllByUsuarioIdOrderByCreatedAtDesc(Long usuarioId);
    long countByUsuarioIdAndLeidaFalse(Long usuarioId);
    Optional<NotificacionJpaEntity> findByIdAndUsuarioId(Long id, Long usuarioId);

    @Modifying
    @Query("UPDATE NotificacionJpaEntity n SET n.leida = true WHERE n.usuarioId = :usuarioId AND n.leida = false")
    void markAllAsReadByUsuarioId(@Param("usuarioId") Long usuarioId);
}

