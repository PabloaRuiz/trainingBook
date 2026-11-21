package com.trainingbook.core.exceptions;

public final class DomainValidationExceptionProvider {

    private DomainValidationExceptionProvider() {
    }

    public static DomainValidationException from(MessageError messageError) {
        return new DomainValidationException(messageError.getDescription());
    }

    public static void throwException(MessageError messageError) {
        throw from(messageError);
    }
}
