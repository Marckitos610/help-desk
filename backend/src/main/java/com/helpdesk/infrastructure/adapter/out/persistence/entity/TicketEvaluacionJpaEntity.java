package com.helpdesk.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "ticket_evaluaciones")
public class TicketEvaluacionJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false, unique = true)
    private TicketJpaEntity ticket;

    @Column(name = "evaluado_por_id", nullable = false)
    private Long evaluadoPorId;

    @Column(nullable = false)
    private short calificacion;

    @Column(columnDefinition = "TEXT")
    private String comentario;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public TicketJpaEntity getTicket() { return ticket; }
    public void setTicket(TicketJpaEntity ticket) { this.ticket = ticket; }
    public Long getEvaluadoPorId() { return evaluadoPorId; }
    public void setEvaluadoPorId(Long evaluadoPorId) { this.evaluadoPorId = evaluadoPorId; }
    public short getCalificacion() { return calificacion; }
    public void setCalificacion(short calificacion) { this.calificacion = calificacion; }
    public String getComentario() { return comentario; }
    public void setComentario(String comentario) { this.comentario = comentario; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}

