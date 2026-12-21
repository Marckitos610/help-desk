package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;

import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Set;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class CalculoSlaDomainServiceTest {

    private final CalculoSlaDomainService service = new CalculoSlaDomainService();

    private final HorarioLaboral horario = new HorarioLaboral(
            LocalTime.of(7, 0),
            LocalTime.of(21, 0),
            Set.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                    DayOfWeek.THURSDAY, DayOfWeek.FRIDAY),
            80,
            72);

    private final ZoneOffset mazatlan = ZoneOffset.ofHours(-7);

    @Test
    void shouldAddMinutesWithinSameWorkday() {
        // Monday 10:00 + 60 min = Monday 11:00
        OffsetDateTime start = OffsetDateTime.of(2026, 12, 7, 10, 0, 0, 0, mazatlan);
        OffsetDateTime deadline = service.calcularFechaLimite(start, 60, horario);

        assertThat(deadline).isEqualTo(OffsetDateTime.of(2026, 12, 7, 11, 0, 0, 0, mazatlan));
    }

    @Test
    void shouldSkipOffHoursAndWeekend() {
        // Friday 20:30 + 60 min -> 30 min Friday + 30 min Monday 07:00 = Monday 07:30
        OffsetDateTime fridayEvening = OffsetDateTime.of(2026, 12, 11, 20, 30, 0, 0, mazatlan);
        OffsetDateTime deadline = service.calcularFechaLimite(fridayEvening, 60, horario);

        assertThat(deadline).isEqualTo(OffsetDateTime.of(2026, 12, 14, 7, 30, 0, 0, mazatlan));
    }

    @Test
    void shouldStartCountingAtNextWorkdayStartWhenCreatedOnWeekend() {
        // Saturday 12:00 + 60 min -> Monday 08:00
        OffsetDateTime saturday = OffsetDateTime.of(2026, 12, 12, 12, 0, 0, 0, mazatlan);
        OffsetDateTime deadline = service.calcularFechaLimite(saturday, 60, horario);

        assertThat(deadline).isEqualTo(OffsetDateTime.of(2026, 12, 14, 8, 0, 0, 0, mazatlan));
    }

    @Test
    void shouldDetectPorVencerAt80PercentAndVencidoAfterDeadline() {
        OffsetDateTime start = OffsetDateTime.of(2026, 12, 7, 10, 0, 0, 0, mazatlan);
        OffsetDateTime deadline = OffsetDateTime.of(2026, 12, 7, 11, 40, 0, 0, mazatlan); // 100 min

        // At 80 min (11:20) -> 80% -> porVencer = true, vencido = false
        OffsetDateTime at80 = OffsetDateTime.of(2026, 12, 7, 11, 20, 0, 0, mazatlan);
        assertThat(service.estaPorVencer(EstadoTicket.EN_PROCESO, start, deadline, 100, at80, horario)).isTrue();
        assertThat(service.estaVencido(EstadoTicket.EN_PROCESO, deadline, at80)).isFalse();

        // At 101 min (11:41) -> vencido = true, porVencer = false
        OffsetDateTime after = OffsetDateTime.of(2026, 12, 7, 11, 41, 0, 0, mazatlan);
        assertThat(service.estaVencido(EstadoTicket.EN_PROCESO, deadline, after)).isTrue();
        assertThat(service.estaPorVencer(EstadoTicket.EN_PROCESO, start, deadline, 100, after, horario)).isFalse();

        // Resolved ticket is neither vencido nor porVencer
        assertThat(service.estaVencido(EstadoTicket.RESUELTA, deadline, after)).isFalse();
    }
}

