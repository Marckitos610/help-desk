package com.helpdesk.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "tickets")
public class TicketJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String folio;

    @Column(nullable = false, length = 255)
    private String asunto;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    @Column(nullable = false, length = 50)
    private String estado;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "solicitante_id", nullable = false)
    private UsuarioJpaEntity solicitante;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "area_id", nullable = false)
    private AreaJpaEntity area;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "tipo_incidencia_id", nullable = false)
    private TipoIncidenciaJpaEntity tipoIncidencia;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "prioridad_id", nullable = false)
    private PrioridadJpaEntity prioridad;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "asignado_a_id")
    private UsuarioJpaEntity asignadoA;

    @Column(name = "fecha_limite_sla")
    private OffsetDateTime fechaLimiteSla;

    @Column(name = "fecha_primera_respuesta")
    private OffsetDateTime fechaPrimeraRespuesta;

    @Column(name = "fecha_resolucion")
    private OffsetDateTime fechaResolucion;

    @Column(name = "fecha_cierre")
    private OffsetDateTime fechaCierre;

    @Column(name = "alerta_por_vencer_enviada", nullable = false)
    private boolean alertaPorVencerEnviada;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFolio() { return folio; }
    public void setFolio(String folio) { this.folio = folio; }
    public String getAsunto() { return asunto; }
    public void setAsunto(String asunto) { this.asunto = asunto; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public UsuarioJpaEntity getSolicitante() { return solicitante; }
    public void setSolicitante(UsuarioJpaEntity solicitante) { this.solicitante = solicitante; }
    public AreaJpaEntity getArea() { return area; }
    public void setArea(AreaJpaEntity area) { this.area = area; }
    public TipoIncidenciaJpaEntity getTipoIncidencia() { return tipoIncidencia; }
    public void setTipoIncidencia(TipoIncidenciaJpaEntity tipoIncidencia) { this.tipoIncidencia = tipoIncidencia; }
    public PrioridadJpaEntity getPrioridad() { return prioridad; }
    public void setPrioridad(PrioridadJpaEntity prioridad) { this.prioridad = prioridad; }
    public UsuarioJpaEntity getAsignadoA() { return asignadoA; }
    public void setAsignadoA(UsuarioJpaEntity asignadoA) { this.asignadoA = asignadoA; }
    public OffsetDateTime getFechaLimiteSla() { return fechaLimiteSla; }
    public void setFechaLimiteSla(OffsetDateTime fechaLimiteSla) { this.fechaLimiteSla = fechaLimiteSla; }
    public OffsetDateTime getFechaPrimeraRespuesta() { return fechaPrimeraRespuesta; }
    public void setFechaPrimeraRespuesta(OffsetDateTime fechaPrimeraRespuesta) { this.fechaPrimeraRespuesta = fechaPrimeraRespuesta; }
    public OffsetDateTime getFechaResolucion() { return fechaResolucion; }
    public void setFechaResolucion(OffsetDateTime fechaResolucion) { this.fechaResolucion = fechaResolucion; }
    public OffsetDateTime getFechaCierre() { return fechaCierre; }
    public void setFechaCierre(OffsetDateTime fechaCierre) { this.fechaCierre = fechaCierre; }
    public boolean isAlertaPorVencerEnviada() { return alertaPorVencerEnviada; }
    public void setAlertaPorVencerEnviada(boolean alertaPorVencerEnviada) { this.alertaPorVencerEnviada = alertaPorVencerEnviada; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}

