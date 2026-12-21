package com.helpdesk.application.port.out;

import com.helpdesk.domain.valueobject.HorarioLaboral;

public interface ConfiguracionSlaPort {
    HorarioLaboral obtenerHorarioLaboral();
    String obtenerPrefijoFolio();
}

