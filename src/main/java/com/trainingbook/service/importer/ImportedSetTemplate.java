package com.trainingbook.service.importer;

import java.math.BigDecimal;

public record ImportedSetTemplate(
        int setNumber,
        BigDecimal loadKg,
        Integer repetitions,
        BigDecimal rpe,
        String notes
) {
}
