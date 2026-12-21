package com.helpdesk.infrastructure.scheduler;

import com.helpdesk.application.port.in.SlaMaintenanceUseCase;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.sla.scheduler-enabled", havingValue = "true", matchIfMissing = true)
public class SlaMaintenanceScheduler {

    private final SlaMaintenanceUseCase slaMaintenanceUseCase;

    public SlaMaintenanceScheduler(SlaMaintenanceUseCase slaMaintenanceUseCase) {
        this.slaMaintenanceUseCase = slaMaintenanceUseCase;
    }

    @Scheduled(fixedDelayString = "${app.sla.check-interval-ms:300000}")
    public void runSlaChecks() {
        slaMaintenanceUseCase.procesarAlertasSlaPorVencer();
        slaMaintenanceUseCase.procesarAutocierreTicketsResueltos();
    }
}

