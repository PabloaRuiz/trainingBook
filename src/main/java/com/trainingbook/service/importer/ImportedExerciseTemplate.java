package com.trainingbook.service.importer;

import java.util.List;
import java.math.BigDecimal;

public record ImportedExerciseTemplate(
        String name,
        String category,
        Integer prescribedSets,
        String prescribedRepetitions,
        BigDecimal prescribedLoadKg,
        String prescriptionNotes,
        List<String> weekDetails,
        List<List<ImportedSetTemplate>> weeklySets
) {
    public ImportedExerciseTemplate(String name, String category, String prescription, List<String> weekDetails) {
        this(name, category, null, prescription, null, null, weekDetails, List.of());
    }
}
