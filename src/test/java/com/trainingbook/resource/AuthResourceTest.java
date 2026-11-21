package com.trainingbook.resource;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class AuthResourceTest {

    @Test
    void shouldRegisterLoginAndReturnCurrentUser() {
        String email = uniqueEmail();

        String accessToken = given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name": "Pablo",
                          "email": "%s",
                          "password": "senha-segura"
                        }
                        """.formatted(email))
                .when().post("/v1/auth/register")
                .then()
                .statusCode(201)
                .body("accessToken", notNullValue())
                .body("user.email", equalTo(email))
                .extract().path("accessToken");

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "email": "%s",
                          "password": "senha-segura"
                        }
                        """.formatted(email))
                .when().post("/v1/auth/login")
                .then()
                .statusCode(200)
                .body("accessToken", notNullValue())
                .body("user.email", equalTo(email));

        given()
                .header("Authorization", "Bearer " + accessToken)
                .when().get("/v1/auth/me")
                .then()
                .statusCode(200)
                .body("email", equalTo(email))
                .body("name", equalTo("Pablo"));
    }

    @Test
    void shouldRejectDuplicateEmails() {
        String email = uniqueEmail();

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name": "Pablo",
                          "email": "%s",
                          "password": "senha-segura"
                        }
                        """.formatted(email))
                .when().post("/v1/auth/register")
                .then()
                .statusCode(201);

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "name": "Outro",
                          "email": "%s",
                          "password": "senha-segura"
                        }
                        """.formatted(email))
                .when().post("/v1/auth/register")
                .then()
                .statusCode(409)
                .body("message", equalTo("Email already in use."));
    }

    private String uniqueEmail() {
        return "auth-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }
}
