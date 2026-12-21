package com.helpdesk.infrastructure.adapter.in.rest;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.adapter.ActividadAdminAdapter;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/configuracion")
@PreAuthorize("hasRole('ADMIN')")
public class ConfiguracionController {
    private static final String GENERAL = "app.ui.config.general";
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final ActividadAdminAdapter actividad;

    public ConfiguracionController(JdbcTemplate jdbc, ObjectMapper json, ActividadAdminAdapter actividad) {
        this.jdbc = jdbc;
        this.json = json;
        this.actividad = actividad;
    }

    public record Dia(String fecha, String descripcion) {}
    public record Datos(Integer plazoConfirmacionDias, String horaInicio, String horaFin,
            List<Integer> diasLaborables, Integer umbralProximaAVencerPorcentaje,
            List<Dia> diasInhabiles, Map<String, Integer> tiemposObjetivoPorPrioridad,
            Long areaId, String origen, Boolean usaConfiguracionPropia) {}

    @GetMapping
    public Datos obtener(@RequestParam(required = false) Long areaId) {
        Datos general = leer(GENERAL, valoresPredeterminados(null, "GENERAL", false));
        if (areaId == null) return general;
        Datos propia = leer(claveArea(areaId), null);
        Datos fuente = propia == null ? general : propia;
        return new Datos(fuente.plazoConfirmacionDias(), fuente.horaInicio(), fuente.horaFin(),
                fuente.diasLaborables(), fuente.umbralProximaAVencerPorcentaje(), general.diasInhabiles(),
                fuente.tiemposObjetivoPorPrioridad(), areaId, propia == null ? "GENERAL" : "AREA", propia != null);
    }

    @PutMapping
    @Transactional
    public void guardar(@RequestParam(required = false) Long areaId, @Valid @RequestBody Datos request,
            @AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest httpRequest) {
        Datos datos = new Datos(request.plazoConfirmacionDias(), request.horaInicio(), request.horaFin(),
                request.diasLaborables(), request.umbralProximaAVencerPorcentaje(), request.diasInhabiles(),
                request.tiemposObjetivoPorPrioridad(), areaId, areaId == null ? "GENERAL" : "AREA", areaId != null);
        guardar(claveArea(areaId), datos);
        actividad.registrar(user.id(), "CONFIGURACION_EDITADA",
                areaId == null ? "Actualizó la configuración general." : "Actualizó la configuración del área " + areaId + ".",
                "configuración", areaId == null ? "general" : areaId, httpRequest);
    }

    @DeleteMapping
    @Transactional
    public void eliminarArea(@RequestParam Long areaId, @AuthenticationPrincipal AuthenticatedUser user,
            HttpServletRequest request) {
        jdbc.update("DELETE FROM configuracion_sistema WHERE clave = ?", claveArea(areaId));
        actividad.registrar(user.id(), "CONFIGURACION_EDITADA", "El área volvió a heredar la configuración general.",
                "configuración", areaId, request);
    }

    @PostMapping("/aplicar-a-todas")
    @Transactional
    public Map<String, Integer> aplicarATodas(@AuthenticationPrincipal AuthenticatedUser user,
            HttpServletRequest request) {
        int afectadas = jdbc.update("DELETE FROM configuracion_sistema WHERE clave LIKE 'app.ui.config.area.%'");
        actividad.registrar(user.id(), "CONFIGURACION_EDITADA", "Aplicó la configuración general a todas las áreas.",
                "configuración", "todas", request);
        return Map.of("afectadas", afectadas);
    }

    @PostMapping("/dias-inhabiles")
    @Transactional
    public Dia agregarDia(@Valid @RequestBody Dia dia, @AuthenticationPrincipal AuthenticatedUser user,
            HttpServletRequest request) {
        Datos actual = leer(GENERAL, valoresPredeterminados(null, "GENERAL", false));
        List<Dia> dias = new java.util.ArrayList<>(actual.diasInhabiles() == null ? List.of() : actual.diasInhabiles());
        dias.removeIf(item -> item.fecha().equals(dia.fecha()));
        dias.add(dia);
        guardar(GENERAL, new Datos(actual.plazoConfirmacionDias(), actual.horaInicio(), actual.horaFin(),
                actual.diasLaborables(), actual.umbralProximaAVencerPorcentaje(), dias,
                actual.tiemposObjetivoPorPrioridad(), null, "GENERAL", false));
        actividad.registrar(user.id(), "DIA_INHABIL_AGREGADO", "Agregó el día inhábil " + dia.fecha() + ".",
                "día inhábil", dia.fecha(), request);
        return dia;
    }

    @DeleteMapping("/dias-inhabiles/{fecha}")
    @Transactional
    public void quitarDia(@PathVariable String fecha, @AuthenticationPrincipal AuthenticatedUser user,
            HttpServletRequest request) {
        Datos actual = leer(GENERAL, valoresPredeterminados(null, "GENERAL", false));
        List<Dia> dias = new java.util.ArrayList<>(actual.diasInhabiles() == null ? List.of() : actual.diasInhabiles());
        dias.removeIf(item -> item.fecha().equals(fecha));
        guardar(GENERAL, new Datos(actual.plazoConfirmacionDias(), actual.horaInicio(), actual.horaFin(),
                actual.diasLaborables(), actual.umbralProximaAVencerPorcentaje(), dias,
                actual.tiemposObjetivoPorPrioridad(), null, "GENERAL", false));
        actividad.registrar(user.id(), "DIA_INHABIL_ELIMINADO", "Eliminó el día inhábil " + fecha + ".",
                "día inhábil", fecha, request);
    }

    private String claveArea(Long areaId) { return areaId == null ? GENERAL : "app.ui.config.area." + areaId; }
    private Datos leer(String clave, Datos defecto) {
        List<String> rows = jdbc.query("SELECT valor FROM configuracion_sistema WHERE clave = ?",
                (rs, row) -> rs.getString(1), clave);
        if (rows.isEmpty()) return defecto;
        try { return json.readValue(rows.get(0), Datos.class); }
        catch (JsonProcessingException ex) { throw new IllegalStateException("Configuración almacenada inválida", ex); }
    }
    private void guardar(String clave, Datos datos) {
        try {
            jdbc.update("INSERT INTO configuracion_sistema(clave, valor, descripcion, updated_at) VALUES (?, ?, ?, ?) "
                    + "ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, updated_at = EXCLUDED.updated_at",
                    clave, json.writeValueAsString(datos), "Configuración de atención", OffsetDateTime.now());
        } catch (JsonProcessingException ex) { throw new IllegalStateException("No se pudo guardar la configuración", ex); }
    }
    private Datos valoresPredeterminados(Long areaId, String origen, boolean propia) {
        return new Datos(3, "07:00", "21:00", List.of(1, 2, 3, 4, 5), 80, List.of(), Map.of(), areaId, origen, propia);
    }
}
