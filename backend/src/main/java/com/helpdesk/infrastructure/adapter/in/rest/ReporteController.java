package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.ReporteUseCase;
import com.helpdesk.application.port.in.ReporteUseCase.ExportedReport;
import com.helpdesk.domain.valueobject.ReporteModels.FiltroReporte;
import com.helpdesk.domain.valueobject.ReporteModels.FormatoExportacion;
import com.helpdesk.domain.valueobject.ReporteModels.IndicadoresReporte;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reportes")
@Tag(name = "Reportes", description = "Indicadores KPI y exportación CSV/XLSX/PDF")
public class ReporteController {

    private final ReporteUseCase reporteUseCase;

    public ReporteController(ReporteUseCase reporteUseCase) {
        this.reporteUseCase = reporteUseCase;
    }

    @GetMapping("/indicadores")
    @Operation(summary = "Obtener indicadores KPI consolidados")
    public IndicadoresReporte obtenerIndicadores(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaFin,
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long tipoIncidenciaId,
            @RequestParam(required = false) Long responsableId) {
        return reporteUseCase.obtenerIndicadores(
                user.id(),
                new FiltroReporte(fechaInicio, fechaFin, areaId, tipoIncidenciaId, responsableId));
    }

    @GetMapping("/exportar")
    @Operation(summary = "Exportar reporte de indicadores en formato CSV, XLSX o PDF")
    public ResponseEntity<byte[]> exportar(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "CSV") FormatoExportacion formato,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaFin,
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long tipoIncidenciaId,
            @RequestParam(required = false) Long responsableId) {
        ExportedReport exported = reporteUseCase.exportarReporte(
                user.id(),
                new FiltroReporte(fechaInicio, fechaFin, areaId, tipoIncidenciaId, responsableId),
                formato);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(exported.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment().filename(exported.filename()).build());
        return ResponseEntity.ok().headers(headers).body(exported.content());
    }
}

