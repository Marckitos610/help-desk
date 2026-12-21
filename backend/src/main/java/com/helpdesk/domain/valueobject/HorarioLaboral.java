package com.helpdesk.domain.valueobject;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Set;

public record HorarioLaboral(
        LocalTime inicio,
        LocalTime fin,
        Set<DayOfWeek> diasHabiles,
        int porcentajeAlertaPorVencer,
        int horasHabilesAutocierre
) {
    public boolean esDiaHabil(DayOfWeek day) {
        return diasHabiles.contains(day);
    }
}

