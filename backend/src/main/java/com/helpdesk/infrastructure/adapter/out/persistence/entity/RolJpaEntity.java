package com.helpdesk.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "roles")
public class RolJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String nombre;

    @Column(length = 255)
    private String descripcion;

    @Column(name = "es_area_operativa", nullable = false)
    private boolean esAreaOperativa;

    @Column(name = "es_admin", nullable = false)
    private boolean esAdmin;

    @Column(name = "puede_ver_todos", nullable = false)
    private boolean puedeVerTodos;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public boolean isEsAreaOperativa() { return esAreaOperativa; }
    public void setEsAreaOperativa(boolean esAreaOperativa) { this.esAreaOperativa = esAreaOperativa; }
    public boolean isEsAdmin() { return esAdmin; }
    public void setEsAdmin(boolean esAdmin) { this.esAdmin = esAdmin; }
    public boolean isPuedeVerTodos() { return puedeVerTodos; }
    public void setPuedeVerTodos(boolean puedeVerTodos) { this.puedeVerTodos = puedeVerTodos; }
}

