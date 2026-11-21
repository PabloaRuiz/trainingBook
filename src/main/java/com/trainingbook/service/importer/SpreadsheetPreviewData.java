package com.trainingbook.service.importer;

import java.util.List;

public record SpreadsheetPreviewData(
        int weeksFound,
        List<ImportedSessionTemplate> sessions,
        List<String> alerts
) {

    public boolean isCompatibleWith(int planningWeeks) {
        return weeksFound == planningWeeks;
    }

    public int getSessionCount() {
        return sessions.size();
    }

    public int getExerciseCount() {
        return sessions.stream().mapToInt(session -> session.exercises().size()).sum();
    }
}
