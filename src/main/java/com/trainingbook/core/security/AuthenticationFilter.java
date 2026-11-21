package com.trainingbook.core.security;

import com.trainingbook.service.CurrentUserContext;
import com.trainingbook.service.TokenService;
import jakarta.annotation.Priority;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;

@Provider
@Priority(Priorities.AUTHENTICATION)
@ApplicationScoped
public class AuthenticationFilter implements ContainerRequestFilter {

    private final TokenService tokenService;
    private final CurrentUserContext currentUserContext;

    @Inject
    public AuthenticationFilter(TokenService tokenService, CurrentUserContext currentUserContext) {
        this.tokenService = tokenService;
        this.currentUserContext = currentUserContext;
    }

    @Override
    public void filter(ContainerRequestContext requestContext) {
        String path = requestContext.getUriInfo().getPath();
        if (path.startsWith("/")) {
            path = path.substring(1);
        }
        if (!requiresAuthentication(path)) {
            return;
        }

        String token = extractBearerToken(requestContext.getHeaderString(HttpHeaders.AUTHORIZATION));
        if (token == null) {
            abort(requestContext);
            return;
        }

        try {
            TokenService.TokenClaims claims = tokenService.verify(token);
            currentUserContext.setEmail(claims.subject());
        } catch (RuntimeException exception) {
            abort(requestContext);
        }
    }

    private boolean requiresAuthentication(String path) {
        return path.startsWith("v1/plannings") || path.equals("v1/auth/me");
    }

    private String extractBearerToken(String header) {
        if (header == null || header.isBlank()) {
            return null;
        }

        String prefix = "Bearer ";
        if (!header.regionMatches(true, 0, prefix, 0, prefix.length())) {
            return null;
        }

        String token = header.substring(prefix.length()).trim();
        return token.isBlank() ? null : token;
    }

    private void abort(ContainerRequestContext requestContext) {
        requestContext.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                .entity(java.util.Map.of("message", "Authentication is required."))
                .build());
    }
}
