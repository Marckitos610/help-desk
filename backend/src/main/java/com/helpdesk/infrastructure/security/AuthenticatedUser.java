package com.helpdesk.infrastructure.security;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

public record AuthenticatedUser(
        Long id,
        String correo,
        String rolNombre,
        Long areaId,
        boolean esAdmin,
        boolean esAreaOperativa,
        boolean puedeVerTodos
) {
    public Collection<? extends GrantedAuthority> authorities() {
        List<GrantedAuthority> list = new ArrayList<>();
        list.add(new SimpleGrantedAuthority("ROLE_" + rolNombre));
        if (esAdmin) {
            list.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        }
        if (puedeVerTodos) {
            list.add(new SimpleGrantedAuthority("ROLE_REPORTES"));
        }
        return list;
    }
}

