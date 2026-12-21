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
@Table(name = "usuarios")
public class UsuarioJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre_completo", nullable = false, length = 255)
    private String nombreCompleto;

    @Column(nullable = false, unique = true, length = 255)
    private String correo;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(length = 160)
    private String descripcion;

    @Column(name = "foto_archivo", length = 255)
    private String fotoArchivo;

    @Column(name = "foto_mime_type", length = 100)
    private String fotoMimeType;

    @Column(name = "portada_archivo", length = 255)
    private String portadaArchivo;

    @Column(name = "portada_mime_type", length = 100)
    private String portadaMimeType;

    @Column(name = "portada_estilo", nullable = false, length = 255)
    private String portadaEstilo = "bg-gradient-to-r from-primary to-primary/60";

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "rol_id", nullable = false)
    private RolJpaEntity rol;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "area_id")
    private AreaJpaEntity area;

    @Column(nullable = false)
    private boolean activo = true;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNombreCompleto() { return nombreCompleto; }
    public void setNombreCompleto(String nombreCompleto) { this.nombreCompleto = nombreCompleto; }
    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public String getFotoArchivo() { return fotoArchivo; }
    public void setFotoArchivo(String fotoArchivo) { this.fotoArchivo = fotoArchivo; }
    public String getFotoMimeType() { return fotoMimeType; }
    public void setFotoMimeType(String fotoMimeType) { this.fotoMimeType = fotoMimeType; }
    public String getPortadaArchivo() { return portadaArchivo; }
    public void setPortadaArchivo(String portadaArchivo) { this.portadaArchivo = portadaArchivo; }
    public String getPortadaMimeType() { return portadaMimeType; }
    public void setPortadaMimeType(String portadaMimeType) { this.portadaMimeType = portadaMimeType; }
    public String getPortadaEstilo() { return portadaEstilo; }
    public void setPortadaEstilo(String portadaEstilo) { this.portadaEstilo = portadaEstilo; }
    public RolJpaEntity getRol() { return rol; }
    public void setRol(RolJpaEntity rol) { this.rol = rol; }
    public AreaJpaEntity getArea() { return area; }
    public void setArea(AreaJpaEntity area) { this.area = area; }
    public boolean isActivo() { return activo; }
    public void setActivo(boolean activo) { this.activo = activo; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}

