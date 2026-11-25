package com.trainingbook.resource.dto;

import com.trainingbook.dominio.PlanningPhase;

import java.time.DayOfWeek;
import java.math.BigDecimal;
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

    public record ManualSessionBatchRequest(
            List<UUID> weekIds,
            String name,
            DayOfWeek dayOfWeek,
            List<ExerciseRequest> exercises
    ) {
    }

    public record SessionCompletionRequest(Boolean completed) {
    }

    public record ExerciseRequest(
            String name,
            Integer sets,
            Integer repetitions,
            String load,
            String notes,
            String category,
            String prescription,
            BigDecimal prescribedLoadKg,
            List<ExecutedSetRequest> executedSets
    ) {
    }

    public record ExecutedSetRequest(Integer setNumber, BigDecimal loadKg, Integer repetitions, BigDecimal rpe, String notes) {}
    public record ExecutedSetResponse(UUID id, Integer setNumber, BigDecimal loadKg, Integer repetitions, BigDecimal rpe, String notes) {}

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
            String notes,
            String category,
            String prescription,
            BigDecimal prescribedLoadKg,
            List<ExecutedSetResponse> executedSets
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
            String prescription,
            List<String> weekDetails,
            List<List<SpreadsheetImportSetResponse>> weeklySets
    ) {
    }

    public record SpreadsheetImportSetResponse(Integer setNumber, BigDecimal loadKg, Integer repetitions, BigDecimal rpe, String notes) {}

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

    public record TrainingMetricsResponse(UUID planningId, List<TrainingMetricsWeekResponse> weeks,
                                          List<TrainingExerciseWeekResponse> exerciseWeeks) {}
    public record TrainingMetricsWeekResponse(
            Integer weekNumber,
            Integer prescribedSets,
            Integer setsWithLoadAndRepetitions,
            BigDecimal recordedVolumeKg,
            boolean volumeMayBePartial,
            BigDecimal averageRpe,
            Integer setsWithRpe,
            Integer prescribedRepetitions,
            Integer executedRepetitions,
            BigDecimal repetitionAdherencePercentage
    ) {}
    public record TrainingExerciseWeekResponse(Integer weekNumber, String exerciseName,
                                               Integer prescribedRepetitions, Integer executedRepetitions,
                                               BigDecimal repetitionAdherencePercentage,
                                               Integer prescribedSets, Integer setsWithLoadAndRepetitions,
                                               BigDecimal recordedVolumeKg, boolean volumeMayBePartial,
                                               BigDecimal averageRpe, Integer setsWithRpe) {}
}
