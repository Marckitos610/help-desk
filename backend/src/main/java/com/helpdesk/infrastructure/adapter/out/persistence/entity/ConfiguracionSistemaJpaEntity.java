package com.helpdesk.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "configuracion_sistema")
public class ConfiguracionSistemaJpaEntity {

    @Id
    @Column(length = 100)
    private String clave;

    @Column(nullable = false, columnDefinition = "text")
    private String valor;

    @Column(length = 255)
    private String descripcion;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public String getClave() { return clave; }
    public void setClave(String clave) { this.clave = clave; }
    public String getValor() { return valor; }
    public void setValor(String valor) { this.valor = valor; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}

