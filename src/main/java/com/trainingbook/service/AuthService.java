package com.trainingbook.service;

import com.trainingbook.dominio.User;
import com.trainingbook.repository.UserRepository;
import com.trainingbook.resource.dto.AuthDtos.AuthResponse;
import com.trainingbook.resource.dto.AuthDtos.AuthenticatedUserResponse;
import com.trainingbook.resource.dto.AuthDtos.LoginRequest;
import com.trainingbook.resource.dto.AuthDtos.RegisterRequest;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import java.util.Map;
import java.util.Locale;

@ApplicationScoped
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordHashService passwordHashService;
    private final TokenService tokenService;

    public AuthService(
            UserRepository userRepository,
            PasswordHashService passwordHashService,
            TokenService tokenService
    ) {
        this.userRepository = userRepository;
        this.passwordHashService = passwordHashService;
        this.tokenService = tokenService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        validatePassword(request.password());
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new WebApplicationException(
                    Response.status(Response.Status.CONFLICT)
                            .entity(Map.of("message", "Email already in use."))
                            .build()
            );
        }

        User user = new User(request.name(), email, passwordHashService.hash(request.password()));
        userRepository.persist(user);
        return toResponse(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new WebApplicationException(
                        Response.status(Response.Status.UNAUTHORIZED)
                                .entity(Map.of("message", "Invalid email or password."))
                                .build()
                ));

        if (!passwordHashService.matches(request.password(), user.getPasswordHash())) {
            throw new WebApplicationException(
                    Response.status(Response.Status.UNAUTHORIZED)
                            .entity(Map.of("message", "Invalid email or password."))
                            .build()
            );
        }

        return toResponse(user);
    }

    @Transactional
    public AuthenticatedUserResponse me(User user) {
        return toUserResponse(user);
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(tokenService.issue(user), toUserResponse(user));
    }

    private AuthenticatedUserResponse toUserResponse(User user) {
        return new AuthenticatedUserResponse(user.getId(), user.getName(), user.getEmail());
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private void validatePassword(String password) {
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required.");
        }
    }
}
