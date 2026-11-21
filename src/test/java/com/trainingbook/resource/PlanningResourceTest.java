package com.trainingbook.resource;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import org.junit.jupiter.api.Test;

import java.io.File;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class PlanningResourceTest {

    @Test
    void shouldRequireAuthenticationForPlanningEndpoints() {
        given()
                .when().get("/v1/plannings")
                .then()
                .statusCode(401);
    }

    @Test
    void shouldManageCompletePlanningHierarchyForAuthenticatedUser() {
        String token = registerAndLogin("hierarchy");

        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Four week cycle",
                          "description": "Four week cycle",
                          "numberOfWeeks": 4
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .body("weeks", hasSize(4))
                .extract().path("id");

        String weekId = authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .body("title", equalTo("Four week cycle"))
                .extract().path("weeks[0].id");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"phase\":\"BASE\"}")
                .when().put("/v1/plannings/" + planningId + "/weeks/" + weekId)
                .then()
                .statusCode(200)
                .body("phase", equalTo("BASE"));

        String sessionId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"name\":\"Treino A\",\"dayOfWeek\":\"MONDAY\"}")
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekId + "/sessions")
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .extract().path("id");

        String exerciseId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name":"Agachamento",
                          "sets":4,
                          "repetitions":8,
                          "load":"80 kg",
                          "notes":"Manter a técnica"
                        }
                        """)
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekId
                        + "/sessions/" + sessionId + "/exercises")
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .extract().path("id");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name":"Agachamento",
                          "sets":5,
                          "repetitions":5,
                          "load":"90 kg",
                          "notes":"Progressão"
                        }
                        """)
                .when().put("/v1/plannings/" + planningId + "/weeks/" + weekId
                        + "/sessions/" + sessionId + "/exercises/" + exerciseId)
                .then()
                .statusCode(200)
                .body("sets", equalTo(5));

        authenticated(token)
                .when().get("/v1/plannings?title=Four week cycle")
                .then()
                .statusCode(200)
                .body("", hasSize(1));

        authenticated(token)
                .when().delete("/v1/plannings/" + planningId + "/weeks/" + weekId
                        + "/sessions/" + sessionId + "/exercises/" + exerciseId)
                .then()
                .statusCode(204);

        authenticated(token)
                .when().delete("/v1/plannings/" + planningId + "/weeks/" + weekId
                        + "/sessions/" + sessionId)
                .then()
                .statusCode(204);

        authenticated(token)
                .when().delete("/v1/plannings/" + planningId)
                .then()
                .statusCode(204);

        authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturnBadRequestForInvalidPlanning() {
        String token = registerAndLogin("invalid-planning");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"title\":\"\",\"numberOfWeeks\":0}")
                .when().post("/v1/plannings")
                .then()
                .statusCode(400)
                .body("message", notNullValue());
    }

    @Test
    void shouldUpdateSessionCompletionAndExposePlanningProgress() {
        String token = registerAndLogin("completion");

        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Strength cycle",
                          "description": "Completion test",
                          "numberOfWeeks": 1
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        String weekId = authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .extract().path("weeks[0].id");

        String sessionId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"name\":\"Treino A\",\"dayOfWeek\":\"MONDAY\"}")
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekId + "/sessions")
                .then()
                .statusCode(201)
                .body("completed", equalTo(false))
                .extract().path("id");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"completed\":true}")
                .when().put("/v1/plannings/" + planningId + "/weeks/" + weekId + "/sessions/" + sessionId + "/completion")
                .then()
                .statusCode(200)
                .body("completed", equalTo(true));

        authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .body("totalSessions", equalTo(1))
                .body("completedSessions", equalTo(1))
                .body("progressPercentage", equalTo(100));

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"completed\":false}")
                .when().put("/v1/plannings/" + planningId + "/weeks/" + weekId + "/sessions/" + sessionId + "/completion")
                .then()
                .statusCode(200)
                .body("completed", equalTo(false));

        authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .body("completedSessions", equalTo(0))
                .body("progressPercentage", equalTo(0));
    }

    @Test
    void shouldPreviewAndImportSpreadsheet() {
        String token = registerAndLogin("spreadsheet");
        File spreadsheet = new File(".codex/Planilha_de_exemplo.xlsx");

        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Imported cycle",
                          "description": "Spreadsheet import",
                          "numberOfWeeks": 7
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        authenticated(token)
                .multiPart("file", spreadsheet)
                .when().post("/v1/plannings/" + planningId + "/spreadsheet-import/preview")
                .then()
                .statusCode(200)
                .body("compatible", equalTo(true))
                .body("weeksFound", equalTo(7))
                .body("sessionCount", equalTo(3))
                .body("exerciseCount", equalTo(22))
                .body("sessions", hasSize(3))
                .body("sessions[0].exerciseCount", equalTo(8));

        authenticated(token)
                .multiPart("file", spreadsheet)
                .when().post("/v1/plannings/" + planningId + "/spreadsheet-import")
                .then()
                .statusCode(200)
                .body("totalSessions", equalTo(21))
                .body("completedSessions", equalTo(0))
                .body("progressPercentage", equalTo(0))
                .body("weeks", hasSize(7))
                .body("weeks[0].sessions", hasSize(3))
                .body("weeks[0].sessions[0].completed", equalTo(false))
                .body("weeks[0].sessions[0].exercises", hasSize(8))
                .body("weeks[0].sessions[0].exercises[0].sets", equalTo(null))
                .body("weeks[0].sessions[0].exercises[0].notes", notNullValue());
    }

    @Test
    void shouldRejectSpreadsheetWithIncompatibleWeeks() {
        String token = registerAndLogin("spreadsheet-weeks");
        File spreadsheet = new File(".codex/Planilha_de_exemplo.xlsx");
        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Imported cycle",
                          "description": "Spreadsheet import",
                          "numberOfWeeks": 4
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        authenticated(token)
                .multiPart("file", spreadsheet)
                .when().post("/v1/plannings/" + planningId + "/spreadsheet-import")
                .then()
                .statusCode(400)
                .body("message", equalTo("Spreadsheet week count must match the planning weeks."));
    }

    @Test
    void shouldRejectCorruptedSpreadsheetWithoutChangingPlanning() {
        String token = registerAndLogin("broken-spreadsheet");
        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Imported cycle",
                          "description": "Spreadsheet import",
                          "numberOfWeeks": 1
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        String weekId = authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .extract().path("weeks[0].id");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"name\":\"Sessao original\",\"dayOfWeek\":\"MONDAY\"}")
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekId + "/sessions")
                .then()
                .statusCode(201);

        authenticated(token)
                .multiPart("file", "broken.xlsx", "not-an-xlsx".getBytes(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .when().post("/v1/plannings/" + planningId + "/spreadsheet-import")
                .then()
                .statusCode(400)
                .body("message", equalTo("Invalid spreadsheet file."));

        authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .body("totalSessions", equalTo(1))
                .body("weeks[0].sessions", hasSize(1))
                .body("weeks[0].sessions[0].name", equalTo("Sessao original"));
    }

    @Test
    void shouldExposeLoadProgressionMetrics() {
        String token = registerAndLogin("metrics");

        String planningId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Strength cycle",
                          "description": "Metrics test",
                          "numberOfWeeks": 2
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        String weekOneId = authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .extract().path("weeks[0].id");

        String weekTwoId = authenticated(token)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(200)
                .extract().path("weeks[1].id");

        String sessionOneId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"name\":\"Treino A\",\"dayOfWeek\":\"MONDAY\"}")
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekOneId + "/sessions")
                .then()
                .statusCode(201)
                .extract().path("id");

        String sessionTwoId = authenticated(token)
                .contentType(ContentType.JSON)
                .body("{\"name\":\"Treino B\",\"dayOfWeek\":\"WEDNESDAY\"}")
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekTwoId + "/sessions")
                .then()
                .statusCode(201)
                .extract().path("id");

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name":"Agachamento",
                          "sets":4,
                          "repetitions":6,
                          "load":"100 kg",
                          "notes":"Semana 1"
                        }
                        """)
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekOneId
                        + "/sessions/" + sessionOneId + "/exercises")
                .then()
                .statusCode(201);

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name":"Agachamento",
                          "sets":4,
                          "repetitions":6,
                          "load":"102,5 kg",
                          "notes":"Semana 2"
                        }
                        """)
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekTwoId
                        + "/sessions/" + sessionTwoId + "/exercises")
                .then()
                .statusCode(201);

        authenticated(token)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name":"Supino",
                          "sets":4,
                          "repetitions":8,
                          "load":"RPE 8",
                          "notes":"Autoregulado"
                        }
                        """)
                .when().post("/v1/plannings/" + planningId + "/weeks/" + weekOneId
                        + "/sessions/" + sessionOneId + "/exercises")
                .then()
                .statusCode(201);

        authenticated(token)
                .when().get("/v1/plannings/" + planningId + "/metrics/load-progression")
                .then()
                .statusCode(200)
                .body("planningId", equalTo(planningId))
                .body("exercises", hasSize(1))
                .body("exercises[0].exerciseName", equalTo("Agachamento"))
                .body("exercises[0].points", hasSize(2))
                .body("exercises[0].points[0].weekNumber", equalTo(1))
                .body("exercises[0].points[0].numericLoad", equalTo(100.0F))
                .body("exercises[0].points[1].weekNumber", equalTo(2))
                .body("exercises[0].points[1].numericLoad", equalTo(102.5F))
                .body("ignoredLoads", hasSize(1))
                .body("ignoredLoads[0].exerciseName", equalTo("Supino"))
                .body("ignoredLoads[0].reason", equalTo("Carga sem valor numerico"));
    }

    @Test
    void shouldIsolatePlanningsBetweenUsers() {
        String ownerToken = registerAndLogin("owner");
        String otherToken = registerAndLogin("other");

        String planningId = authenticated(ownerToken)
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "title": "Private cycle",
                          "description": "Only one user can see this",
                          "numberOfWeeks": 1
                        }
                        """)
                .when().post("/v1/plannings")
                .then()
                .statusCode(201)
                .extract().path("id");

        authenticated(otherToken)
                .when().get("/v1/plannings/" + planningId)
                .then()
                .statusCode(404);

        authenticated(otherToken)
                .when().get("/v1/plannings")
                .then()
                .statusCode(200)
                .body("", hasSize(0));
    }

    private String registerAndLogin(String prefix) {
        String email = uniqueEmail(prefix);
        return given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name": "%s",
                          "email": "%s",
                          "password": "senha-segura"
                        }
                        """.formatted(prefix, email))
                .when().post("/v1/auth/register")
                .then()
                .statusCode(201)
                .extract().path("accessToken");
    }

    private RequestSpecification authenticated(String token) {
        return given().header("Authorization", "Bearer " + token);
    }

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }
}
