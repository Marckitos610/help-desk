package com.helpdesk.component;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

class EvaluacionNotificacionReporteComponentTest extends AbstractComponentTest {

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAs(String correo) throws Exception {
        String body = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "correo": "%s", "password": "password" }
                                """.formatted(correo)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("accessToken").asText();
    }

    @Test
    void shouldEvaluateTicketReadNotificationsAndExportReports() throws Exception {
        String solToken = loginAs("jordan.reyes@helpdesk.com");
        String agenteToken = loginAs("taylor.navarro@helpdesk.com");
        String supervisorToken = loginAs("morgan.silva@helpdesk.com");

        // Create ticket, assign to agente.dev (id=3), resolve it
        MockMultipartFile dataPart = new MockMultipartFile(
                "data", "", "application/json",
                """
                {
                  "areaId": 1,
                  "tipoIncidenciaId": 1,
                  "prioridadId": 1,
                  "asunto": "Falla en login OAuth",
                  "descripcion": "No redirige tras callback"
                }
                """.getBytes());
        String ticketBody = mockMvc.perform(multipart("/api/v1/tickets")
                        .file(dataPart)
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long ticketId = objectMapper.readTree(ticketBody).get("id").asLong();

        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/asignar")
                        .header("Authorization", "Bearer " + agenteToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "asignadoAId": 3 }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/estado")
                        .header("Authorization", "Bearer " + agenteToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "nuevoEstado": "RESUELTA", "comentario": "Corregido callback" }
                                """))
                .andExpect(status().isOk());

        // Solicitante should have a notification from RESUELTA
        String notifBody = mockMvc.perform(get("/api/v1/notificaciones")
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.noLeidasCount").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andReturn().getResponse().getContentAsString();
        long notifId = objectMapper.readTree(notifBody).get("items").get(0).get("id").asLong();

        mockMvc.perform(patch("/api/v1/notificaciones/" + notifId + "/leer")
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.leida").value(true));

        mockMvc.perform(patch("/api/v1/notificaciones/leer-todas")
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isOk());

        // Solicitante evaluates ticket -> status becomes CERRADA
        mockMvc.perform(post("/api/v1/tickets/" + ticketId + "/evaluacion")
                        .header("Authorization", "Bearer " + solToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "calificacion": 5, "comentario": "Muy rápido" }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.calificacion").value(5));

        mockMvc.perform(get("/api/v1/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CERRADA"))
                .andExpect(jsonPath("$.evaluacion.calificacion").value(5));

        // Solicitante forbidden from reports
        mockMvc.perform(get("/api/v1/reportes/indicadores")
                        .header("Authorization", "Bearer " + solToken))
                .andExpect(status().isForbidden());

        // Supervisor fetches KPIs and exports CSV, XLSX, PDF
        mockMvc.perform(get("/api/v1/reportes/indicadores")
                        .header("Authorization", "Bearer " + supervisorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumen.recibidas").isNumber())
                .andExpect(jsonPath("$.cargaPorResponsable").isArray());

        for (String formato : new String[]{"CSV", "XLSX", "PDF"}) {
            byte[] bytes = mockMvc.perform(get("/api/v1/reportes/exportar?formato=" + formato)
                            .header("Authorization", "Bearer " + supervisorToken))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Disposition",
                            org.hamcrest.Matchers.containsString("reporte_tickets_")))
                    .andReturn().getResponse().getContentAsByteArray();
            assertThat(bytes.length).isGreaterThan(10);
        }
    }
}

