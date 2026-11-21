package com.trainingbook.resource.dto;

import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(String name, String email, String password) {
    }

    public record LoginRequest(String email, String password) {
    }

    public record AuthResponse(String accessToken, AuthenticatedUserResponse user) {
    }

    public record AuthenticatedUserResponse(UUID id, String name, String email) {
    }
}
