package com.helpdesk.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("e2e")
class TicketLifecycleE2ETest {

    @BeforeAll
    static void setup() {
        String baseUrl = System.getenv("E2E_BASE_URL");
        RestAssured.baseURI = (baseUrl != null && !baseUrl.isBlank())
                ? baseUrl
                : "http://localhost:18080";
    }

    private String login(String correo) {
        return given()
                .contentType(ContentType.JSON)
                .body("""
                        { "correo": "%s", "password": "password" }
                        """.formatted(correo))
                .when()
                .post("/api/v1/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");
    }

    @Test
    void fullEndToEndTicketLifecycleAgainstContainerizedStack() {
        String solToken = login("jordan.reyes@helpdesk.com");
        String agenteToken = login("taylor.navarro@helpdesk.com");
        String adminToken = login("alex.rivera@helpdesk.com");
        String supervisorToken = login("morgan.silva@helpdesk.com");

        // 1. Create ticket with attachment
        int ticketId = given()
                .header("Authorization", "Bearer " + solToken)
                .multiPart("data", """
                        {
                          "areaId": 1,
                          "tipoIncidenciaId": 1,
                          "prioridadId": 2,
                          "asunto": "E2E: Bug en exportación",
                          "descripcion": "Prueba integral en Docker Compose"
                        }
                        """, "application/json")
                .multiPart("archivos", "evidencia.png", new byte[]{1, 2, 3, 4}, "image/png")
                .when()
                .post("/api/v1/tickets")
                .then()
                .statusCode(201)
                .body("folio", startsWith("TCK-"))
                .body("estado", equalTo("ABIERTA"))
                .body("fechaLimiteSla", notNullValue())
                .extract()
                .path("id");

        // 2. Assign to agente.dev (id=3)
        given()
                .header("Authorization", "Bearer " + agenteToken)
                .contentType(ContentType.JSON)
                .body("""
                        { "asignadoAId": 3 }
                        """)
                .when()
                .patch("/api/v1/tickets/" + ticketId + "/asignar")
                .then()
                .statusCode(200)
                .body("asignadoA.id", equalTo(3));

        // 3. Reenviar to Soporte Técnico (areaId=1, tipoIncidenciaId=1)
        given()
                .header("Authorization", "Bearer " + adminToken)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "nuevaAreaId": 1,
                          "nuevoTipoIncidenciaId": 1,
                          "motivo": "Transferencia E2E"
                        }
                        """)
                .when()
                .patch("/api/v1/tickets/" + ticketId + "/reenviar")
                .then()
                .statusCode(200)
                .body("estado", equalTo("ABIERTA"))
                .body("asignadoA", nullValue());

        // 4. Comment as solicitante
        given()
                .header("Authorization", "Bearer " + solToken)
                .multiPart("data", """
                        { "contenido": "Comentario E2E del solicitante", "esNotaInterna": true }
                        """, "application/json")
                .when()
                .post("/api/v1/tickets/" + ticketId + "/comentarios")
                .then()
                .statusCode(201)
                .body("esNotaInterna", equalTo(false));

        // 5. Transition EN_PROCESO -> RESUELTA (as admin, who belongs to Soporte Técnico)
        given()
                .header("Authorization", "Bearer " + adminToken)
                .contentType(ContentType.JSON)
                .body("""
                        { "nuevoEstado": "EN_PROCESO", "comentario": "Atendiendo" }
                        """)
                .when()
                .patch("/api/v1/tickets/" + ticketId + "/estado")
                .then()
                .statusCode(200)
                .body("estado", equalTo("EN_PROCESO"));

        given()
                .header("Authorization", "Bearer " + adminToken)
                .contentType(ContentType.JSON)
                .body("""
                        { "nuevoEstado": "RESUELTA", "comentario": "Resuelto en E2E" }
                        """)
                .when()
                .patch("/api/v1/tickets/" + ticketId + "/estado")
                .then()
                .statusCode(200)
                .body("estado", equalTo("RESUELTA"));

        // 6. Evaluate & close
        given()
                .header("Authorization", "Bearer " + solToken)
                .contentType(ContentType.JSON)
                .body("""
                        { "calificacion": 5, "comentario": "Excelente servicio" }
                        """)
                .when()
                .post("/api/v1/tickets/" + ticketId + "/evaluacion")
                .then()
                .statusCode(201)
                .body("calificacion", equalTo(5));

        // 7. Verify history, notifications, and KPIs
        given()
                .header("Authorization", "Bearer " + solToken)
                .when()
                .get("/api/v1/tickets/" + ticketId + "/historial")
                .then()
                .statusCode(200)
                .body("size()", greaterThanOrEqualTo(5));

        given()
                .header("Authorization", "Bearer " + solToken)
                .when()
                .get("/api/v1/notificaciones")
                .then()
                .statusCode(200)
                .body("noLeidasCount", greaterThanOrEqualTo(1));

        given()
                .header("Authorization", "Bearer " + supervisorToken)
                .when()
                .get("/api/v1/reportes/indicadores")
                .then()
                .statusCode(200)
                .body("resumen.recibidas", greaterThanOrEqualTo(1))
                .body("resumen.atendidas", greaterThanOrEqualTo(1));

        given()
                .header("Authorization", "Bearer " + supervisorToken)
                .when()
                .get("/api/v1/reportes/exportar?formato=CSV")
                .then()
                .statusCode(200)
                .header("Content-Disposition", containsString("reporte_tickets_"))
                .body(containsString("Recibidas"));
    }
}

