package com.helpdesk.component;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class FlywayAndHealthComponentTest extends AbstractComponentTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldApplyFlywayMigrationsAndSeedData() {
        Integer rolesCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM roles", Integer.class);
        Integer areasCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM areas", Integer.class);
        Integer prioridadesCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM prioridades", Integer.class);
        Integer usuariosCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM usuarios", Integer.class);

        assertThat(rolesCount).isGreaterThanOrEqualTo(4);
        assertThat(areasCount).isGreaterThanOrEqualTo(4);
        assertThat(prioridadesCount).isGreaterThanOrEqualTo(4);
        assertThat(usuariosCount).isGreaterThanOrEqualTo(4);
    }

    @Test
    void shouldExposeActuatorHealthAndOpenApiDocs() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists());
    }

    @Test
    void shouldReturnRfc7807UnauthorizedWhenAccessingProtectedEndpointWithoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/tickets"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("No autenticado"))
                .andExpect(jsonPath("$.timestamp").exists());
    }
}

