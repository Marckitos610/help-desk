package com.helpdesk.component;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

class AdminComponentTest extends AbstractComponentTest {

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAs(String correo) throws Exception {
        String body = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "correo": "%s",
                                  "password": "password"
                                }
                                """.formatted(correo)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("accessToken").asText();
    }

    @Test
    void shouldForbidNonAdminUsersFromAdminEndpoints() throws Exception {
        String solicitanteToken = loginAs("jordan.reyes@helpdesk.com");

        mockMvc.perform(get("/api/v1/admin/usuarios")
                        .header("Authorization", "Bearer " + solicitanteToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void shouldManageUsuariosAreasTiposAndPrioridadesAsAdmin() throws Exception {
        String adminToken = loginAs("alex.rivera@helpdesk.com");

        // Reject operative role (AGENTE id=3) without areaId
        mockMvc.perform(post("/api/v1/admin/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nombreCompleto": "Agente Sin Area",
                                  "correo": "sinarea@helpdesk.com",
                                  "password": "TempPassword123!",
                                  "rolId": 3,
                                  "areaId": null
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.areaId").exists());

        // Create Area + logical delete
        String areaBody = mockMvc.perform(post("/api/v1/admin/areas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nombre": "Seguridad Informática",
                                  "descripcion": "Auditoría y respuesta a incidentes"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.activo").value(true))
                .andReturn().getResponse().getContentAsString();
        long areaId = objectMapper.readTree(areaBody).get("id").asLong();

        mockMvc.perform(patch("/api/v1/admin/areas/" + areaId + "/estado")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "activo": false }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(false));

        // Update Priority SLA
        mockMvc.perform(put("/api/v1/admin/prioridades/2")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nombre": "Alta",
                                  "tiempoObjetivoMinutos": 360,
                                  "colorHex": "#EA580C",
                                  "activo": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tiempoObjetivoMinutos").value(360));
    }
}

