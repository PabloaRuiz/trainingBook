package com.trainingbook.dominio;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PlanningTest {

    @Test
    void shouldGenerateAndResizeWeeks() {
        Planning planning = new Planning("Strength cycle", "Base cycle", 3);

        assertEquals(3, planning.getWeeks().size());
        assertEquals(1, planning.getWeeks().getFirst().getWeekNumber());
        assertEquals(3, planning.getWeeks().getLast().getWeekNumber());

        planning.updateDetails("Strength cycle", "Base cycle", 5);
        assertEquals(5, planning.getWeeks().size());

        planning.updateDetails("Strength cycle", "Base cycle", 2);
        assertEquals(2, planning.getWeeks().size());
    }

    @Test
    void shouldRejectInvalidPlanning() {
        assertThrows(IllegalArgumentException.class, () -> new Planning("", null, 4));
        assertThrows(IllegalArgumentException.class, () -> new Planning("Cycle", null, 0));
        assertThrows(IllegalArgumentException.class, () -> new Planning("Cycle", null, 53));
    }

    @Test
    void shouldCalculateProgressFromCompletedSessions() {
        Planning planning = new Planning("Strength cycle", "Base cycle", 2);
        TrainingSession sessionA = new TrainingSession("Treino A", java.time.DayOfWeek.MONDAY);
        TrainingSession sessionB = new TrainingSession("Treino B", java.time.DayOfWeek.WEDNESDAY);
        TrainingSession sessionC = new TrainingSession("Treino C", java.time.DayOfWeek.FRIDAY);

        planning.getWeeks().get(0).getSessions().add(sessionA);
        planning.getWeeks().get(0).getSessions().add(sessionB);
        planning.getWeeks().get(1).getSessions().add(sessionC);

        assertEquals(3, planning.getTotalSessions());
        assertEquals(0, planning.getCompletedSessions());
        assertEquals(0, planning.getProgressPercentage());

        sessionA.setCompleted(true);
        assertEquals(1, planning.getCompletedSessions());
        assertEquals(33, planning.getProgressPercentage());

        sessionB.setCompleted(true);
        sessionC.setCompleted(true);
        assertEquals(3, planning.getCompletedSessions());
        assertEquals(100, planning.getProgressPercentage());

        planning.getWeeks().get(1).getSessions().clear();
        assertEquals(2, planning.getTotalSessions());
        assertEquals(2, planning.getCompletedSessions());
        assertEquals(100, planning.getProgressPercentage());
    }
}
