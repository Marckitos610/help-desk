package com.helpdesk.domain.model;

public record Rol(
        Long id,
        String nombre,
        String descripcion,
        boolean esAreaOperativa,
        boolean esAdmin,
        boolean puedeVerTodos
) {
}

