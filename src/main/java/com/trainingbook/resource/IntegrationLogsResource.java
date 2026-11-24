package com.trainingbook.resource;

import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

@Path("/v1/integration/logs")
public class IntegrationLogsResource {

    private static final String TOKEN_NOT_CONFIGURED = "__integration_token_not_configured__";

    private final String integrationToken;
    private final String logDirectory;

    @Inject
    public IntegrationLogsResource(
            @ConfigProperty(name = "trainingbook.integration.token", defaultValue = TOKEN_NOT_CONFIGURED) String integrationToken,
            @ConfigProperty(name = "trainingbook.logs.directory", defaultValue = "/data") String logDirectory
    ) {
        this.integrationToken = integrationToken;
        this.logDirectory = logDirectory;
    }

    @GET
    @Path("/{date}")
    @Produces(MediaType.APPLICATION_OCTET_STREAM)
    public Response downloadDailyLog(@PathParam("date") String date, @HeaderParam(HttpHeaders.AUTHORIZATION) String authorization) {
        if (!isAuthorized(authorization)) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .header(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
                    .build();
        }

        final LocalDate requestedDate;
        try {
            requestedDate = LocalDate.parse(date);
        } catch (DateTimeParseException exception) {
            return Response.status(Response.Status.BAD_REQUEST).build();
        }

        String filename = requestedDate.equals(LocalDate.now())
                ? "trainingbook.log"
                : "trainingbook.log." + requestedDate;
        java.nio.file.Path logFile = java.nio.file.Path.of(logDirectory, filename);
        if (!Files.isRegularFile(logFile) || !Files.isReadable(logFile)) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }

        return Response.ok(logFile.toFile(), MediaType.APPLICATION_OCTET_STREAM)
                .header("Content-Disposition", "attachment; filename=\"trainingbook-" + requestedDate + ".log\"")
                .build();
    }

    private boolean isAuthorized(String authorization) {
        if (integrationToken.equals(TOKEN_NOT_CONFIGURED) || integrationToken.isBlank()
                || authorization == null || !authorization.startsWith("Bearer ")) {
            return false;
        }
        byte[] expected = integrationToken.getBytes(StandardCharsets.UTF_8);
        byte[] supplied = authorization.substring("Bearer ".length()).trim().getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, supplied);
    }
}
