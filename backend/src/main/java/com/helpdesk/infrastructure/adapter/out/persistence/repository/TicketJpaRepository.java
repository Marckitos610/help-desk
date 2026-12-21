package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface TicketJpaRepository
        extends JpaRepository<TicketJpaEntity, Long>, JpaSpecificationExecutor<TicketJpaEntity> {

    @Query(value = "SELECT nextval('ticket_folio_seq')", nativeQuery = true)
    long nextFolioSequence();

    List<TicketJpaEntity> findAllByEstadoInAndAlertaPorVencerEnviadaFalse(List<String> estados);

    List<TicketJpaEntity> findAllByEstado(String estado);
}

