package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.ConfiguracionSistemaJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.ConfiguracionSistemaJpaRepository;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class ConfiguracionSlaAdapter implements ConfiguracionSlaPort {

    private final ConfiguracionSistemaJpaRepository repository;
    private final String defaultStart;
    private final String defaultEnd;
    private final String defaultWorkDays;
    private final int defaultWarningPercent;
    private final int defaultAutoCloseHours;
    private final String folioPrefix;

    public ConfiguracionSlaAdapter(
            ConfiguracionSistemaJpaRepository repository,
            @Value("${app.sla.workday-start:07:00}") String defaultStart,
            @Value("${app.sla.workday-end:21:00}") String defaultEnd,
            @Value("${app.sla.work-days:MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY}") String defaultWorkDays,
            @Value("${app.sla.warning-threshold-percent:80}") int defaultWarningPercent,
            @Value("${app.sla.auto-close-business-hours:72}") int defaultAutoCloseHours,
            @Value("${app.ticket.folio-prefix:TCK}") String folioPrefix) {
        this.repository = repository;
        this.defaultStart = defaultStart;
        this.defaultEnd = defaultEnd;
        this.defaultWorkDays = defaultWorkDays;
        this.defaultWarningPercent = defaultWarningPercent;
        this.defaultAutoCloseHours = defaultAutoCloseHours;
        this.folioPrefix = folioPrefix;
    }

    @Override
    public HorarioLaboral obtenerHorarioLaboral() {
        Map<String, String> config = repository.findAll().stream()
                .collect(Collectors.toMap(ConfiguracionSistemaJpaEntity::getClave, ConfiguracionSistemaJpaEntity::getValor));

        LocalTime start = LocalTime.parse(config.getOrDefault("sla.workday.start", defaultStart));
        LocalTime end = LocalTime.parse(config.getOrDefault("sla.workday.end", defaultEnd));
        String daysRaw = config.getOrDefault("sla.workdays", defaultWorkDays);
        Set<DayOfWeek> days = Arrays.stream(daysRaw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(DayOfWeek::valueOf)
                .collect(Collectors.toSet());
        int warning = Integer.parseInt(config.getOrDefault(
                "sla.warning.percent", String.valueOf(defaultWarningPercent)));
        int autoClose = Integer.parseInt(config.getOrDefault(
                "ticket.auto_close.business_hours", String.valueOf(defaultAutoCloseHours)));

        return new HorarioLaboral(start, end, days, warning, autoClose);
    }

    @Override
    public String obtenerPrefijoFolio() {
        return folioPrefix;
    }
}

