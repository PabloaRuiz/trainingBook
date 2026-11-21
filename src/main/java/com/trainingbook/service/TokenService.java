package com.trainingbook.service;

import com.trainingbook.dominio.User;
import io.vertx.core.json.JsonObject;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import javax.crypto.Mac;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;

@ApplicationScoped
public class TokenService {

    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

    @ConfigProperty(name = "trainingbook.auth.secret")
    String secret;

    @ConfigProperty(name = "trainingbook.auth.issuer", defaultValue = "trainingbook")
    String issuer;

    @ConfigProperty(name = "trainingbook.auth.expiration-seconds", defaultValue = "86400")
    long expirationSeconds;

    private SecretKey secretKey;

    @PostConstruct
    void init() {
        secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    public String issue(User user) {
        long now = Instant.now().getEpochSecond();
        JsonObject payload = new JsonObject()
                .put("iss", issuer)
                .put("sub", user.getEmail())
                .put("name", user.getName())
                .put("iat", now)
                .put("exp", now + expirationSeconds);

        String encodedHeader = base64Url(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
        String encodedPayload = base64Url(payload.encode().getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedHeader + "." + encodedPayload);
        return encodedHeader + "." + encodedPayload + "." + signature;
    }

    public TokenClaims verify(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Authentication token is required.");
        }

        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new IllegalArgumentException("Authentication token is invalid.");
        }

        String expectedSignature = sign(parts[0] + "." + parts[1]);
        if (!constantTimeEquals(expectedSignature, parts[2])) {
            throw new IllegalArgumentException("Authentication token is invalid.");
        }

        JsonObject payload = new JsonObject(new String(base64UrlDecode(parts[1]), StandardCharsets.UTF_8));
        String subject = payload.getString("sub");
        String tokenIssuer = payload.getString("iss");
        long expiresAt = payload.getLong("exp", 0L);
        if (subject == null || subject.isBlank() || tokenIssuer == null || !issuer.equals(tokenIssuer)) {
            throw new IllegalArgumentException("Authentication token is invalid.");
        }
        if (expiresAt <= Instant.now().getEpochSecond()) {
            throw new IllegalArgumentException("Authentication token has expired.");
        }

        return new TokenClaims(
                subject,
                payload.getString("name"),
                tokenIssuer
        );
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(secretKey);
            return base64Url(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Failed to sign authentication token.", exception);
        }
    }

    private String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private byte[] base64UrlDecode(String value) {
        return Base64.getUrlDecoder().decode(value);
    }

    private boolean constantTimeEquals(String left, String right) {
        if (left.length() != right.length()) {
            return false;
        }

        int result = 0;
        for (int index = 0; index < left.length(); index++) {
            result |= left.charAt(index) ^ right.charAt(index);
        }
        return result == 0;
    }

    public record TokenClaims(String subject, String name, String issuer) {
    }
}
