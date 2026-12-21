package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ReporteQueryPort;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.ReporteModels.AreaIndicador;
import com.helpdesk.domain.valueobject.ReporteModels.CargaResponsableIndicador;
import com.helpdesk.domain.valueobject.ReporteModels.FiltroReporte;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;
import com.helpdesk.domain.valueobject.ReporteModels.ResumenIndicadores;
import com.helpdesk.domain.valueobject.ReporteModels.TopIncidenciaIndicador;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketEvaluacionJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketEvaluacionJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import jakarta.persistence.criteria.Predicate;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

@Repository
public class ReporteQueryAdapter implements ReporteQueryPort {

    private final TicketJpaRepository ticketRepository;
    private final TicketEvaluacionJpaRepository evaluacionRepository;
    private final CalculoSlaDomainService calculoSla;
    private final ClockPort clockPort;

    public ReporteQueryAdapter(
            TicketJpaRepository ticketRepository,
            TicketEvaluacionJpaRepository evaluacionRepository,
            CalculoSlaDomainService calculoSla,
            ClockPort clockPort) {
        this.ticketRepository = ticketRepository;
        this.evaluacionRepository = evaluacionRepository;
        this.calculoSla = calculoSla;
        this.clockPort = clockPort;
    }

    @Override
    public IndicadoresReporte calcularIndicadores(FiltroReporte filtro) {
        OffsetDateTime ahora = clockPort.now();
        ZoneOffset offset = ahora.getOffset();

        Specification<TicketJpaEntity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filtro.fechaInicio() != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("createdAt"), filtro.fechaInicio().atStartOfDay().atOffset(offset)));
            }
            if (filtro.fechaFin() != null) {
                predicates.add(cb.lessThanOrEqualTo(
                        root.get("createdAt"), filtro.fechaFin().atTime(23, 59, 59).atOffset(offset)));
            }
            if (filtro.areaId() != null) {
                predicates.add(cb.equal(root.get("area").get("id"), filtro.areaId()));
            }
            if (filtro.tipoIncidenciaId() != null) {
                predicates.add(cb.equal(root.get("tipoIncidencia").get("id"), filtro.tipoIncidenciaId()));
            }
            if (filtro.responsableId() != null) {
                predicates.add(cb.equal(root.get("asignadoA").get("id"), filtro.responsableId()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        List<TicketJpaEntity> tickets = ticketRepository.findAll(spec);
        long recibidas = tickets.size();
        long atendidas = 0;
        long pendientes = 0;
        long vencidas = 0;
        long sumPrimeraResp = 0;
        long countPrimeraResp = 0;
        long sumResolucion = 0;
        long countResolucion = 0;

        Map<String, long[]> areaStats = new LinkedHashMap<>();
        Map<String, Long> tipoStats = new LinkedHashMap<>();
        Map<String, long[]> respStats = new LinkedHashMap<>();

        for (TicketJpaEntity t : tickets) {
            EstadoTicket estado = EstadoTicket.valueOf(t.getEstado());
            if (estado.esTerminalOFinalizado()) {
                atendidas++;
            } else {
                pendientes++;
            }
            boolean isVencido = calculoSla.estaVencido(estado, t.getFechaLimiteSla(), ahora);
            if (isVencido) {
                vencidas++;
            }
            if (t.getFechaPrimeraRespuesta() != null) {
                sumPrimeraResp += Math.max(0, Duration.between(t.getCreatedAt(), t.getFechaPrimeraRespuesta()).toMinutes());
                countPrimeraResp++;
            }
            if (t.getFechaResolucion() != null) {
                sumResolucion += Math.max(0, Duration.between(t.getCreatedAt(), t.getFechaResolucion()).toMinutes());
                countResolucion++;
            }

            String areaNombre = t.getArea().getNombre();
            long[] aCounts = areaStats.computeIfAbsent(areaNombre, k -> new long[2]);
            aCounts[0]++;
            if (isVencido) aCounts[1]++;

            String tipoKey = t.getTipoIncidencia().getNombre() + "||" + areaNombre;
            tipoStats.merge(tipoKey, 1L, Long::sum);

            if (t.getAsignadoA() != null) {
                String respNombre = t.getAsignadoA().getNombreCompleto();
                long[] rCounts = respStats.computeIfAbsent(respNombre, k -> new long[2]);
                if (estado.esTerminalOFinalizado()) {
                    rCounts[1]++;
                } else {
                    rCounts[0]++;
                }
            }
        }

        List<Long> ticketIds = tickets.stream().map(TicketJpaEntity::getId).toList();
        double promedioSatisfaccion = 0.0;
        if (!ticketIds.isEmpty()) {
            List<TicketEvaluacionJpaEntity> evals = evaluacionRepository.findAll().stream()
                    .filter(e -> ticketIds.contains(e.getTicket().getId()))
                    .toList();
            if (!evals.isEmpty()) {
                double avg = evals.stream().mapToInt(TicketEvaluacionJpaEntity::getCalificacion).average().orElse(0.0);
                promedioSatisfaccion = Math.round(avg * 10.0) / 10.0;
            }
        }

        ResumenIndicadores resumen = new ResumenIndicadores(
                recibidas,
                atendidas,
                pendientes,
                vencidas,
                countPrimeraResp > 0 ? sumPrimeraResp / countPrimeraResp : 0,
                countResolucion > 0 ? sumResolucion / countResolucion : 0,
                promedioSatisfaccion);

        List<AreaIndicador> porArea = areaStats.entrySet().stream()
                .map(e -> new AreaIndicador(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        List<TopIncidenciaIndicador> topIncidencias = tipoStats.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder()))
                .limit(10)
                .map(e -> {
                    String[] parts = e.getKey().split("\\|\\|", 2);
                    return new TopIncidenciaIndicador(parts[0], parts[1], e.getValue());
                })
                .collect(Collectors.toList());

        List<CargaResponsableIndicador> carga = respStats.entrySet().stream()
                .map(e -> new CargaResponsableIndicador(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        return new IndicadoresReporte(resumen, porArea, topIncidencias, carga);
    }
}

