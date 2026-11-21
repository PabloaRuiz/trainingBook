package com.trainingbook.resource.dto;

import com.trainingbook.dominio.PlanningPhase;

import java.time.DayOfWeek;
import java.util.List;
import java.util.UUID;

public final class PlanningDtos {

    private PlanningDtos() {
    }

    public record PlanningRequest(String title, String description, Integer numberOfWeeks) {
    }

    public record WeekRequest(PlanningPhase phase) {
    }

    public record SessionRequest(String name, DayOfWeek dayOfWeek) {
    }

    public record SessionCompletionRequest(Boolean completed) {
    }

    public record ExerciseRequest(
            String name,
            Integer sets,
            Integer repetitions,
            String load,
            String notes
    ) {
    }

    public record PlanningResponse(
            UUID id,
            String title,
            String description,
            Integer numberOfWeeks,
            Integer totalSessions,
            Integer completedSessions,
            Integer progressPercentage,
            List<WeekResponse> weeks
    ) {
    }

    public record WeekResponse(
            UUID id,
            Integer weekNumber,
            PlanningPhase phase,
            List<SessionResponse> sessions
    ) {
    }

    public record SessionResponse(
            UUID id,
            String name,
            DayOfWeek dayOfWeek,
            boolean completed,
            List<ExerciseResponse> exercises
    ) {
    }

    public record ExerciseResponse(
            UUID id,
            String name,
            Integer sets,
            Integer repetitions,
            String load,
            String notes
    ) {
    }

    public record SpreadsheetImportPreviewResponse(
            boolean compatible,
            Integer planningWeeks,
            Integer weeksFound,
            Integer sessionCount,
            Integer exerciseCount,
            List<String> alerts,
            List<SpreadsheetImportSessionResponse> sessions
    ) {
    }

    public record SpreadsheetImportSessionResponse(
            String name,
            DayOfWeek dayOfWeek,
            Integer exerciseCount,
            List<SpreadsheetImportExerciseResponse> exercises
    ) {
    }

    public record SpreadsheetImportExerciseResponse(
            String name,
            String category,
            String prescription
    ) {
    }

    public record LoadProgressionResponse(
            UUID planningId,
            List<LoadProgressionExerciseResponse> exercises,
            List<IgnoredLoadResponse> ignoredLoads
    ) {
    }

    public record LoadProgressionExerciseResponse(
            String exerciseName,
            List<LoadProgressionPointResponse> points
    ) {
    }

    public record LoadProgressionPointResponse(
            Integer weekNumber,
            String sessionName,
            DayOfWeek dayOfWeek,
            String rawLoad,
            Double numericLoad,
            String unit,
            String notes
    ) {
    }

    public record IgnoredLoadResponse(
            String exerciseName,
            Integer weekNumber,
            String sessionName,
            String rawLoad,
            String reason
    ) {
    }
}
