package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.ExecutedSet;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.TrainingSession;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TrainingMetricsServiceTest {

    @Test
    void calculatesVolumeAndAverageRpeWithoutTreatingMissingValuesAsZero() {
        Planning planning = new Planning("Ciclo", "", 1);
        var week = planning.getWeeks().getFirst();
        var session = new TrainingSession("Treino A", DayOfWeek.MONDAY);
        session.getExercises().add(Exercise.imported("Agachamento", 3, 8, "70 kg", null, null, "3 x 8", null,
                List.of(
                        new ExecutedSet(1, new BigDecimal("70"), 8, new BigDecimal("8"), null),
                        new ExecutedSet(2, new BigDecimal("65"), 6, new BigDecimal("9"), null),
                        new ExecutedSet(3, null, null, null, null)
                )));
        session.getExercises().add(Exercise.imported("Supino", 2, 10, "50 kg", null, null, "2 x 10", null,
                List.of(
                        new ExecutedSet(1, new BigDecimal("50"), 10, new BigDecimal("7"), null),
                        new ExecutedSet(2, new BigDecimal("52.5"), 8, new BigDecimal("8"), null)
                )));
        week.getSessions().add(session);

        var result = new TrainingMetricsService().buildMetrics(planning).weeks().getFirst();
        assertEquals(5, result.prescribedSets());
        assertEquals(4, result.setsWithLoadAndRepetitions());
        assertEquals(new BigDecimal("1870.00"), result.recordedVolumeKg());
        assertTrue(result.volumeMayBePartial());
        assertEquals(new BigDecimal("8.00"), result.averageRpe());
        assertEquals(4, result.setsWithRpe());
        assertEquals(44, result.prescribedRepetitions());
        assertEquals(32, result.executedRepetitions());
        assertEquals(new BigDecimal("72.73"), result.repetitionAdherencePercentage());
        var exerciseMetrics = new TrainingMetricsService().buildMetrics(planning).exerciseWeeks();
        var exerciseWeek = exerciseMetrics.getFirst();
        assertEquals("Agachamento", exerciseWeek.exerciseName());
        assertEquals(14, exerciseWeek.executedRepetitions());
        assertEquals(new BigDecimal("950.00"), exerciseWeek.recordedVolumeKg());
        assertEquals(new BigDecimal("8.50"), exerciseWeek.averageRpe());
        assertEquals("Supino", exerciseMetrics.getLast().exerciseName());
        assertEquals(new BigDecimal("920.00"), exerciseMetrics.getLast().recordedVolumeKg());
        assertEquals(new BigDecimal("7.50"), exerciseMetrics.getLast().averageRpe());
    }

    @Test
    void leavesVolumeAndRpeMissingWhenNoExecutionValuesExist() {
        Planning planning = new Planning("Ciclo", "", 1);
        var session = new TrainingSession("Treino A", DayOfWeek.MONDAY);
        session.getExercises().add(new Exercise("Supino", 3, 8, "", null));
        planning.getWeeks().getFirst().getSessions().add(session);

        var result = new TrainingMetricsService().buildMetrics(planning).weeks().getFirst();
        assertNull(result.recordedVolumeKg());
        assertNull(result.averageRpe());
    }
}
