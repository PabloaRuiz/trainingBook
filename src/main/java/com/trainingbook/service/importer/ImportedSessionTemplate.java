package com.trainingbook.service.importer;

import java.time.DayOfWeek;
import java.util.List;

public record ImportedSessionTemplate(
        String name,
        DayOfWeek dayOfWeek,
        List<ImportedExerciseTemplate> exercises
) {
}
