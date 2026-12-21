package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.ConfiguracionSistemaJpaEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConfiguracionSistemaJpaRepository extends JpaRepository<ConfiguracionSistemaJpaEntity, String> {
}

