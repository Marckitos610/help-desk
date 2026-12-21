package com.helpdesk.application.service;

import com.helpdesk.application.port.in.ReporteUseCase;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ReporteExporterPort;
import com.helpdesk.application.port.out.ReporteQueryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.exception.AccesoDenegadoException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.valueobject.ReporteModels.FiltroReporte;
import com.helpdesk.domain.valueobject.ReporteModels.FormatoExportacion;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;
import java.time.format.DateTimeFormatter;

public class ReporteService implements ReporteUseCase {

    private final ReporteQueryPort reporteQueryPort;
    private final ReporteExporterPort reporteExporterPort;
    private final UsuarioRepositoryPort usuarioRepository;
    private final ClockPort clockPort;

    public ReporteService(
            ReporteQueryPort reporteQueryPort,
            ReporteExporterPort reporteExporterPort,
            UsuarioRepositoryPort usuarioRepository,
            ClockPort clockPort) {
        this.reporteQueryPort = reporteQueryPort;
        this.reporteExporterPort = reporteExporterPort;
        this.usuarioRepository = usuarioRepository;
        this.clockPort = clockPort;
    }

    @Override
    public IndicadoresReporte obtenerIndicadores(Long usuarioId, FiltroReporte filtro) {
        FiltroReporte effectiveFilter = aplicarRbac(usuarioId, filtro);
        return reporteQueryPort.calcularIndicadores(effectiveFilter);
    }

    @Override
    public ExportedReport exportarReporte(Long usuarioId, FiltroReporte filtro, FormatoExportacion formato) {
        IndicadoresReporte indicadores = obtenerIndicadores(usuarioId, filtro);
        byte[] content = reporteExporterPort.export(indicadores, formato);
        String period = clockPort.now().format(DateTimeFormatter.ofPattern("yyyy-MM"));
        String ext = formato.name().toLowerCase();
        String contentType = switch (formato) {
            case CSV -> "text/csv; charset=utf-8";
            case XLSX -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case PDF -> "application/pdf";
        };
        return new ExportedReport(content, "reporte_tickets_" + period + "." + ext, contentType);
    }

    private FiltroReporte aplicarRbac(Long usuarioId, FiltroReporte filtro) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado: " + usuarioId));

        if (!usuario.rol().puedeVerTodos() && !usuario.rol().esAdmin() && !usuario.rol().esAreaOperativa()) {
            throw new AccesoDenegadoException("No tiene permisos para consultar reportes e indicadores.");
        }

        Long areaFilter = filtro.areaId();
        if (!usuario.rol().puedeVerTodos() && !usuario.rol().esAdmin() && usuario.rol().esAreaOperativa()) {
            areaFilter = usuario.area() != null ? usuario.area().id() : -1L;
        }

        return new FiltroReporte(
                filtro.fechaInicio(),
                filtro.fechaFin(),
                areaFilter,
                filtro.tipoIncidenciaId(),
                filtro.responsableId());
    }
}

