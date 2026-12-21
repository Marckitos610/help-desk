package com.helpdesk.component;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

class TicketComponentTest extends AbstractComponentTest {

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
    void shouldExecuteFullTicketLifecycleWithAttachmentsRbacAndHistory() throws Exception {
        String solicitanteToken = loginAs("jordan.reyes@helpdesk.com");
        String agenteDevToken = loginAs("taylor.navarro@helpdesk.com");
        String adminToken = loginAs("alex.rivera@helpdesk.com");

        // 1. Solicitante creates ticket in Desarrollo y Bugs (areaId=3, tipoIncidenciaId=5, prioridadId=2) with PNG
        MockMultipartFile dataPart = new MockMultipartFile(
                "data", "", "application/json",
                """
                {
                  "areaId": 3,
                  "tipoIncidenciaId": 5,
                  "prioridadId": 2,
                  "asunto": "Error al exportar CSV",
                  "descripcion": "Arroja 500 cuando no hay filtros"
                }
                """.getBytes());
        MockMultipartFile filePart = new MockMultipartFile(
                "archivos", "captura.png", "image/png", new byte[]{1, 2, 3, 4});

        String createResp = mockMvc.perform(multipart("/api/v1/tickets")
                        .file(dataPart)
                        .file(filePart)
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.folio").value(org.hamcrest.Matchers.startsWith("TCK-")))
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.fechaLimiteSla").exists())
                .andReturn().getResponse().getContentAsString();

        long ticketId = objectMapper.readTree(createResp).get("id").asLong();

        // 2. Detail + attachment download
        String detailResp = mockMvc.perform(get("/api/v1/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adjuntos", hasSize(1)))
                .andReturn().getResponse().getContentAsString();

        JsonNode detailJson = objectMapper.readTree(detailResp);
        String urlDescarga = detailJson.get("adjuntos").get(0).get("urlDescarga").asText();

        mockMvc.perform(get(urlDescarga)
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isOk())
                .andExpect(content().bytes(new byte[]{1, 2, 3, 4}));

        // 3. Invalid transition ABIERTA -> CERRADA returns 422
        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/estado")
                        .header("Authorization", "Bearer " + agenteDevToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "nuevoEstado": "CERRADA" }
                                """))
                .andExpect(status().isUnprocessableEntity());

        // 4. Assign to agente.dev (id=3)
        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/asignar")
                        .header("Authorization", "Bearer " + agenteDevToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "asignadoAId": 3 }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.asignadoA.id").value(3));

        // 5. Transition to EN_PROCESO
        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/estado")
                        .header("Authorization", "Bearer " + agenteDevToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "nuevoEstado": "EN_PROCESO", "comentario": "Revisando logs" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EN_PROCESO"));

        // 6. Internal note by agent hidden from solicitante; solicitante note forced public
        MockMultipartFile internalNote = new MockMultipartFile(
                "data", "", "application/json",
                """
                { "contenido": "Nota interna técnica", "esNotaInterna": true }
                """.getBytes());
        mockMvc.perform(multipart("/api/v1/tickets/" + ticketId + "/comentarios")
                        .file(internalNote)
                        .header("Authorization", "Bearer " + agenteDevToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.esNotaInterna").value(true));

        MockMultipartFile solNote = new MockMultipartFile(
                "data", "", "application/json",
                """
                { "contenido": "Gracias por revisar", "esNotaInterna": true }
                """.getBytes());
        mockMvc.perform(multipart("/api/v1/tickets/" + ticketId + "/comentarios")
                        .file(solNote)
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.esNotaInterna").value(false));

        mockMvc.perform(get("/api/v1/tickets/" + ticketId + "/comentarios")
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].contenido").value("Gracias por revisar"));

        // 7. Reenviar to Soporte Técnico (areaId=1, tipoIncidenciaId=1)
        mockMvc.perform(patch("/api/v1/tickets/" + ticketId + "/reenviar")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nuevaAreaId": 1,
                                  "nuevoTipoIncidenciaId": 1,
                                  "motivo": "Corresponde a Soporte Técnico"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.asignadoA").isEmpty())
                .andExpect(jsonPath("$.area.id").value(1));

        // 8. Immutable history has CREACION, ASIGNACION, CAMBIO_ESTADO, REENVIO_AREA
        mockMvc.perform(get("/api/v1/tickets/" + ticketId + "/historial")
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)));
    }
}

