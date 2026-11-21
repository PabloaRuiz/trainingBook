package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.PlanningWeek;
import com.trainingbook.dominio.TrainingSession;
import com.trainingbook.resource.dto.PlanningDtos.IgnoredLoadResponse;
import com.trainingbook.resource.dto.PlanningDtos.LoadProgressionExerciseResponse;
import com.trainingbook.resource.dto.PlanningDtos.LoadProgressionPointResponse;
import com.trainingbook.resource.dto.PlanningDtos.LoadProgressionResponse;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@ApplicationScoped
public class LoadProgressionService {

    private static final Pattern SIMPLE_LOAD_PATTERN = Pattern.compile("^\\s*(\\d+(?:[.,]\\d+)?)\\s*(kg)?\\s*$", Pattern.CASE_INSENSITIVE);

    public LoadProgressionResponse buildProgression(Planning planning) {
        List<ExerciseAggregation> aggregations = new ArrayList<>();
        List<IgnoredLoadResponse> ignoredLoads = new ArrayList<>();

        for (PlanningWeek week : planning.getWeeks()) {
            for (TrainingSession session : week.getSessions()) {
                for (Exercise exercise : session.getExercises()) {
                    Optional<ParsedLoad> parsedLoad = parseLoad(exercise.getLoad());
                    if (parsedLoad.isPresent()) {
                        ExerciseAggregation aggregation = findOrCreateAggregation(aggregations, exercise.getName());
                        ParsedLoad load = parsedLoad.get();
                        aggregation.points().add(new LoadProgressionPointResponse(
                                week.getWeekNumber(),
                                session.getName(),
                                session.getDayOfWeek(),
                                exercise.getLoad(),
                                load.value(),
                                load.unit(),
                                exercise.getNotes()
                        ));
                        continue;
                    }
                    if (exercise.getLoad() != null && !exercise.getLoad().isBlank()) {
                        ignoredLoads.add(new IgnoredLoadResponse(
                                exercise.getName(),
                                week.getWeekNumber(),
                                session.getName(),
                                exercise.getLoad(),
                                "Carga sem valor numerico"
                        ));
                    }
                }
            }
        }

        List<LoadProgressionExerciseResponse> exercises = aggregations.stream()
                .map(aggregation -> new LoadProgressionExerciseResponse(
                        aggregation.exerciseName(),
                        aggregation.points().stream()
                                .sorted(Comparator
                                        .comparing(LoadProgressionPointResponse::weekNumber)
                                        .thenComparing(LoadProgressionPointResponse::sessionName)
                                        .thenComparing(point -> point.dayOfWeek().getValue()))
                                .toList()
                ))
                .sorted(Comparator.comparing(LoadProgressionExerciseResponse::exerciseName, String.CASE_INSENSITIVE_ORDER))
                .toList();

        List<IgnoredLoadResponse> sortedIgnoredLoads = ignoredLoads.stream()
                .sorted(Comparator
                        .comparing(IgnoredLoadResponse::weekNumber)
                        .thenComparing(IgnoredLoadResponse::sessionName)
                        .thenComparing(IgnoredLoadResponse::exerciseName, String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new LoadProgressionResponse(planning.getId(), exercises, sortedIgnoredLoads);
    }

    Optional<ParsedLoad> parseLoad(String rawLoad) {
        if (rawLoad == null || rawLoad.isBlank()) {
            return Optional.empty();
        }
        Matcher matcher = SIMPLE_LOAD_PATTERN.matcher(rawLoad.trim());
        if (!matcher.matches()) {
            return Optional.empty();
        }
        String normalized = matcher.group(1).replace(',', '.');
        double value = Double.parseDouble(normalized);
        String unit = matcher.group(2) == null ? null : matcher.group(2).toLowerCase(Locale.ROOT);
        return Optional.of(new ParsedLoad(value, unit));
    }

    private ExerciseAggregation findOrCreateAggregation(List<ExerciseAggregation> aggregations, String exerciseName) {
        return aggregations.stream()
                .filter(item -> item.exerciseName().equalsIgnoreCase(exerciseName))
                .findFirst()
                .orElseGet(() -> {
                    ExerciseAggregation created = new ExerciseAggregation(exerciseName, new ArrayList<>());
                    aggregations.add(created);
                    return created;
                });
    }

    record ParsedLoad(double value, String unit) {
    }

    private record ExerciseAggregation(String exerciseName, List<LoadProgressionPointResponse> points) {
    }
}
