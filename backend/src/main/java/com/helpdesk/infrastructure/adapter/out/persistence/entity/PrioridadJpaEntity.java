package com.helpdesk.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "prioridades")
public class PrioridadJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String nombre;

    @Column(name = "nivel_orden", nullable = false)
    private int nivelOrden;

    @Column(name = "tiempo_objetivo_minutos", nullable = false)
    private int tiempoObjetivoMinutos;

    @Column(name = "color_hex", length = 20)
    private String colorHex;

    @Column(nullable = false)
    private boolean activo = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public int getNivelOrden() { return nivelOrden; }
    public void setNivelOrden(int nivelOrden) { this.nivelOrden = nivelOrden; }
    public int getTiempoObjetivoMinutos() { return tiempoObjetivoMinutos; }
    public void setTiempoObjetivoMinutos(int tiempoObjetivoMinutos) { this.tiempoObjetivoMinutos = tiempoObjetivoMinutos; }
    public String getColorHex() { return colorHex; }
    public void setColorHex(String colorHex) { this.colorHex = colorHex; }
    public boolean isActivo() { return activo; }
    public void setActivo(boolean activo) { this.activo = activo; }
}

