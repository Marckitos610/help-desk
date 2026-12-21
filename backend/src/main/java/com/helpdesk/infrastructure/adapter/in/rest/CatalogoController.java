package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.CatalogoUseCase;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.AreaCatalogoDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.PrioridadCatalogoDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.TipoIncidenciaCatalogoDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/catalogos")
@Tag(name = "Catálogos", description = "Catálogos públicos de solo lectura (registros activos)")
public class CatalogoController {

    private final CatalogoUseCase catalogoUseCase;

    public CatalogoController(CatalogoUseCase catalogoUseCase) {
        this.catalogoUseCase = catalogoUseCase;
    }

    @GetMapping("/areas")
    @Operation(summary = "Listar áreas activas")
    public List<AreaCatalogoDto> listarAreas() {
        return catalogoUseCase.listarAreasActivas().stream().map(AreaCatalogoDto::from).toList();
    }

    @GetMapping("/areas/{areaId}/tipos-incidencia")
    @Operation(summary = "Listar tipos de incidencia activos de un área")
    public List<TipoIncidenciaCatalogoDto> listarTiposIncidencia(@PathVariable Long areaId) {
        return catalogoUseCase.listarTiposIncidenciaActivosPorArea(areaId)
                .stream().map(TipoIncidenciaCatalogoDto::from).toList();
    }

    @GetMapping("/prioridades")
    @Operation(summary = "Listar prioridades activas")
    public List<PrioridadCatalogoDto> listarPrioridades() {
        return catalogoUseCase.listarPrioridadesActivas()
                .stream().map(PrioridadCatalogoDto::from).toList();
    }
}

