package com.trainingbook.resource;

import com.trainingbook.resource.dto.AuthDtos.AuthResponse;
import com.trainingbook.resource.dto.AuthDtos.AuthenticatedUserResponse;
import com.trainingbook.resource.dto.AuthDtos.LoginRequest;
import com.trainingbook.resource.dto.AuthDtos.RegisterRequest;
import com.trainingbook.service.AuthService;
import com.trainingbook.service.CurrentUserService;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Response;

import static jakarta.ws.rs.core.MediaType.APPLICATION_JSON;

@Path("/v1/auth")
@Produces(APPLICATION_JSON)
@Consumes(APPLICATION_JSON)
public class AuthResource {

    private final AuthService authService;
    private final CurrentUserService currentUserService;

    public AuthResource(AuthService authService, CurrentUserService currentUserService) {
        this.authService = authService;
        this.currentUserService = currentUserService;
    }

    @POST
    @Path("/register")
    public Response register(RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return Response.status(Response.Status.CREATED).entity(response).build();
    }

    @POST
    @Path("/login")
    public AuthResponse login(LoginRequest request) {
        return authService.login(request);
    }

    @GET
    @Path("/me")
    @Transactional
    public AuthenticatedUserResponse me() {
        return authService.me(currentUserService.requireUser());
    }
}
