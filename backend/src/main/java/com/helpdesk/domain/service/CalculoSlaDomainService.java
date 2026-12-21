package com.helpdesk.domain.service;

import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Pure domain service calculating SLA deadlines and elapsed business minutes.
 */
public class CalculoSlaDomainService {

    public OffsetDateTime calcularFechaLimite(OffsetDateTime inicio, int minutosObjetivo, HorarioLaboral horario) {
        if (minutosObjetivo <= 0) {
            return inicio;
        }
        ZoneOffset offset = inicio.getOffset();
        LocalDate fecha = inicio.toLocalDate();
        LocalTime hora = inicio.toLocalTime();
        long restantes = minutosObjetivo;

        while (restantes > 0) {
            if (!horario.esDiaHabil(fecha.getDayOfWeek()) || !hora.isBefore(horario.fin())) {
                fecha = fecha.plusDays(1);
                hora = horario.inicio();
                continue;
            }
            if (hora.isBefore(horario.inicio())) {
                hora = horario.inicio();
            }
            long disponiblesHoy = Duration.between(hora, horario.fin()).toMinutes();
            if (restantes <= disponiblesHoy) {
                hora = hora.plusMinutes(restantes);
                restantes = 0;
            } else {
                restantes -= disponiblesHoy;
                fecha = fecha.plusDays(1);
                hora = horario.inicio();
            }
        }
        return OffsetDateTime.of(fecha, hora, offset);
    }

    public long calcularMinutosHabilesTranscurridos(
            OffsetDateTime inicio, OffsetDateTime fin, HorarioLaboral horario) {
        if (!fin.isAfter(inicio)) {
            return 0;
        }
        LocalDate fecha = inicio.toLocalDate();
        LocalTime hora = inicio.toLocalTime();
        LocalDate fechaFin = fin.toLocalDate();
        LocalTime horaFin = fin.toLocalTime();
        long total = 0;

        while (fecha.isBefore(fechaFin) || (fecha.isEqual(fechaFin) && hora.isBefore(horaFin))) {
            if (!horario.esDiaHabil(fecha.getDayOfWeek()) || !hora.isBefore(horario.fin())) {
                fecha = fecha.plusDays(1);
                hora = horario.inicio();
                continue;
            }
            if (hora.isBefore(horario.inicio())) {
                hora = horario.inicio();
            }
            LocalTime limiteDia = fecha.isEqual(fechaFin) && horaFin.isBefore(horario.fin())
                    ? horaFin
                    : horario.fin();
            if (hora.isBefore(limiteDia)) {
                total += Duration.between(hora, limiteDia).toMinutes();
            }
            if (fecha.isEqual(fechaFin)) {
                break;
            }
            fecha = fecha.plusDays(1);
            hora = horario.inicio();
        }
        return total;
    }

    public boolean estaVencido(EstadoTicket estado, OffsetDateTime fechaLimiteSla, OffsetDateTime ahora) {
        if (estado.esTerminalOFinalizado() || fechaLimiteSla == null) {
            return false;
        }
        return ahora.isAfter(fechaLimiteSla);
    }

    public boolean estaPorVencer(
            EstadoTicket estado,
            OffsetDateTime createdAt,
            OffsetDateTime fechaLimiteSla,
            int tiempoObjetivoMinutos,
            OffsetDateTime ahora,
            HorarioLaboral horario) {
        if (estado.esTerminalOFinalizado() || fechaLimiteSla == null || estaVencido(estado, fechaLimiteSla, ahora)) {
            return false;
        }
        if (tiempoObjetivoMinutos <= 0) {
            return false;
        }
        long transcurridos = calcularMinutosHabilesTranscurridos(createdAt, ahora, horario);
        double porcentaje = (transcurridos * 100.0) / tiempoObjetivoMinutos;
        return porcentaje >= horario.porcentajeAlertaPorVencer();
    }
}

