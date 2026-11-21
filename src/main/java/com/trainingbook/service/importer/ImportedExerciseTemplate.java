package com.trainingbook.service.importer;

import java.util.List;

public record ImportedExerciseTemplate(
        String name,
        String category,
        String prescription,
        List<String> weekDetails
) {
}
