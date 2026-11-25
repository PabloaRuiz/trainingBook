package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.PlanningWeek;
import com.trainingbook.dominio.TrainingSession;
import org.openjdk.jmh.annotations.Benchmark;
import org.openjdk.jmh.annotations.BenchmarkMode;
import org.openjdk.jmh.annotations.Mode;
import org.openjdk.jmh.annotations.OutputTimeUnit;
import org.openjdk.jmh.annotations.Scope;
import org.openjdk.jmh.annotations.State;

import java.time.DayOfWeek;
import java.util.concurrent.TimeUnit;

@State(Scope.Benchmark)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MILLISECONDS)
public class LoadProgressionBenchmark {

    private final LoadProgressionService service = new LoadProgressionService();
    private final Planning planning = createPlanning();

    @Benchmark
    public Object buildProgressionForTypicalPlanning() {
        return service.buildProgression(planning);
    }

    private static Planning createPlanning() {
        Planning planning = new Planning("Benchmark plan", "Synthetic data for repeatable measurements", 12);
        for (PlanningWeek week : planning.getWeeks()) {
            for (int sessionIndex = 0; sessionIndex < 4; sessionIndex++) {
                TrainingSession session = new TrainingSession(
                        "Session " + (sessionIndex + 1), DayOfWeek.of(sessionIndex + 1));
                for (int exerciseIndex = 0; exerciseIndex < 8; exerciseIndex++) {
                    String exerciseName = "Exercise " + (exerciseIndex + 1);
                    session.getExercises().add(new Exercise(
                            exerciseName, 3, 10,
                            (20 + exerciseIndex * 2 + week.getWeekNumber()) + " kg",
                            "Benchmark note"));
                }
                week.getSessions().add(session);
            }
        }
        return planning;
    }
}
