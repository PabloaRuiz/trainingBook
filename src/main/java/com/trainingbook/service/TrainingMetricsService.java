package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.PlanningWeek;
import com.trainingbook.dominio.TrainingSession;
import com.trainingbook.resource.dto.PlanningDtos.TrainingMetricsResponse;
import com.trainingbook.resource.dto.PlanningDtos.TrainingMetricsWeekResponse;
import com.trainingbook.resource.dto.PlanningDtos.TrainingExerciseWeekResponse;
import jakarta.enterprise.context.ApplicationScoped;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;

@ApplicationScoped
public class TrainingMetricsService {

    public TrainingMetricsResponse buildMetrics(Planning planning) {
        List<TrainingMetricsWeekResponse> result = new ArrayList<>();
        List<TrainingExerciseWeekResponse> exerciseWeeks = new ArrayList<>();
        for (PlanningWeek week : planning.getWeeks()) {
            int prescribedSets = 0;
            int executedSets = 0;
            int rpeCount = 0;
            BigDecimal volume = BigDecimal.ZERO;
            BigDecimal rpeSum = BigDecimal.ZERO;
            int prescribedRepetitions = 0;
            int executedRepetitions = 0;
            Map<String, ExerciseWeekAccumulator> byExercise = new LinkedHashMap<>();
            for (TrainingSession session : week.getSessions()) {
                for (Exercise exercise : session.getExercises()) {
                    prescribedSets += exercise.getSets() == null ? 0 : exercise.getSets();
                    ExerciseWeekAccumulator exerciseWeek = byExercise.computeIfAbsent(exercise.getName(), ignored -> new ExerciseWeekAccumulator());
                    if (exercise.getSets() != null && exercise.getRepetitions() != null) {
                        int prescribed = exercise.getSets() * exercise.getRepetitions();
                        prescribedRepetitions += prescribed;
                        exerciseWeek.prescribedRepetitions += prescribed;
                    }
                    exerciseWeek.prescribedSets += exercise.getSets() == null ? 0 : exercise.getSets();
                    for (var set : exercise.getExecutedSets()) {
                        if (set.getRepetitions() != null) {
                            executedRepetitions += set.getRepetitions();
                            exerciseWeek.executedRepetitions += set.getRepetitions();
                        }
                        if (set.getLoadKg() != null && set.getRepetitions() != null) {
                            executedSets++;
                            BigDecimal setVolume = set.getLoadKg().multiply(BigDecimal.valueOf(set.getRepetitions()));
                            volume = volume.add(setVolume);
                            exerciseWeek.volume = exerciseWeek.volume.add(setVolume);
                            exerciseWeek.setsWithLoadAndRepetitions++;
                        }
                        if (set.getRpe() != null) {
                            rpeCount++;
                            rpeSum = rpeSum.add(set.getRpe());
                            exerciseWeek.rpeCount++;
                            exerciseWeek.rpeSum = exerciseWeek.rpeSum.add(set.getRpe());
                        }
                    }
                }
            }
            byExercise.forEach((name, values) -> exerciseWeeks.add(new TrainingExerciseWeekResponse(
                    week.getWeekNumber(), name, values.prescribedRepetitions, values.executedRepetitions,
                    adherence(values.prescribedRepetitions, values.executedRepetitions),
                    values.prescribedSets, values.setsWithLoadAndRepetitions,
                    values.setsWithLoadAndRepetitions == 0 ? null : values.volume.setScale(2, java.math.RoundingMode.HALF_UP),
                    values.setsWithLoadAndRepetitions < values.prescribedSets,
                    values.rpeCount == 0 ? null : values.rpeSum.divide(BigDecimal.valueOf(values.rpeCount), 2, java.math.RoundingMode.HALF_UP),
                    values.rpeCount)));
            BigDecimal averageRpe = rpeCount == 0 ? null
                    : rpeSum.divide(BigDecimal.valueOf(rpeCount), 2, java.math.RoundingMode.HALF_UP);
            result.add(new TrainingMetricsWeekResponse(
                    week.getWeekNumber(), prescribedSets, executedSets,
                    executedSets == 0 ? null : volume.setScale(2, java.math.RoundingMode.HALF_UP),
                    executedSets < prescribedSets, averageRpe, rpeCount,
                    prescribedRepetitions, executedRepetitions,
                    adherence(prescribedRepetitions, executedRepetitions)
            ));
        }
        return new TrainingMetricsResponse(planning.getId(), List.copyOf(result), List.copyOf(exerciseWeeks));
    }

    private BigDecimal adherence(int prescribed, int executed) {
        if (prescribed == 0 || executed == 0) return null;
        return BigDecimal.valueOf(executed).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(prescribed), 2, java.math.RoundingMode.HALF_UP);
    }

    private static final class ExerciseWeekAccumulator {
        private int prescribedRepetitions;
        private int executedRepetitions;
        private int prescribedSets;
        private int setsWithLoadAndRepetitions;
        private BigDecimal volume = BigDecimal.ZERO;
        private BigDecimal rpeSum = BigDecimal.ZERO;
        private int rpeCount;
    }
}
