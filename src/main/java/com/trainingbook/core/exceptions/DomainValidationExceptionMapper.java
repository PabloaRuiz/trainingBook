package com.trainingbook.core.exceptions;

import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.Map;

@Provider
public class DomainValidationExceptionMapper implements ExceptionMapper<DomainValidationException> {

    @Override
    public Response toResponse(DomainValidationException exception) {
        return Response.status(Response.Status.BAD_REQUEST)
                .entity(Map.of("message", exception.getMessage()))
                .build();
    }
}
