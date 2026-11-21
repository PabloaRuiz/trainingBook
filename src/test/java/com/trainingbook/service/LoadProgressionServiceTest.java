package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.TrainingSession;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoadProgressionServiceTest {

    private final LoadProgressionService service = new LoadProgressionService();

    @Test
    void shouldParseSimpleNumericLoad() {
        Optional<LoadProgressionService.ParsedLoad> parsed = service.parseLoad("100 kg");

        assertTrue(parsed.isPresent());
        assertEquals(100.0, parsed.get().value());
        assertEquals("kg", parsed.get().unit());
    }

    @Test
    void shouldParseDecimalLoadWithComma() {
        Optional<LoadProgressionService.ParsedLoad> parsed = service.parseLoad("82,5 kg");

        assertTrue(parsed.isPresent());
        assertEquals(82.5, parsed.get().value());
        assertEquals("kg", parsed.get().unit());
    }

    @Test
    void shouldIgnoreInvalidLoadFormats() {
        assertTrue(service.parseLoad("2x24 kg").isEmpty());
        assertTrue(service.parseLoad("RPE 8").isEmpty());
        assertTrue(service.parseLoad("progressivo").isEmpty());
    }

    @Test
    void shouldGroupExercisesAndSortPointsByWeek() {
        Planning planning = new Planning("Strength cycle", "Metrics test", 2);
        TrainingSession weekTwoSession = new TrainingSession("Treino B", DayOfWeek.WEDNESDAY);
        weekTwoSession.getExercises().add(new Exercise("Agachamento", 4, 6, "105 kg", "Semana 2"));
        TrainingSession weekOneSession = new TrainingSession("Treino A", DayOfWeek.MONDAY);
        weekOneSession.getExercises().add(new Exercise("Agachamento", 4, 6, "100 kg", "Semana 1"));

        planning.getWeeks().get(1).getSessions().add(weekTwoSession);
        planning.getWeeks().get(0).getSessions().add(weekOneSession);

        var response = service.buildProgression(planning);

        assertEquals(1, response.exercises().size());
        assertEquals("Agachamento", response.exercises().getFirst().exerciseName());
        assertEquals(2, response.exercises().getFirst().points().size());
        assertEquals(1, response.exercises().getFirst().points().getFirst().weekNumber());
        assertEquals(2, response.exercises().getFirst().points().getLast().weekNumber());
    }

    @Test
    void shouldCollectIgnoredLoads() {
        Planning planning = new Planning("Strength cycle", "Metrics test", 1);
        TrainingSession session = new TrainingSession("Treino A", DayOfWeek.MONDAY);
        session.getExercises().add(new Exercise("Supino", 4, 6, "RPE 8", "Sem peso fixo"));
        planning.getWeeks().getFirst().getSessions().add(session);

        var response = service.buildProgression(planning);

        assertEquals(0, response.exercises().size());
        assertEquals(1, response.ignoredLoads().size());
        assertEquals("Supino", response.ignoredLoads().getFirst().exerciseName());
        assertEquals("Carga sem valor numerico", response.ignoredLoads().getFirst().reason());
    }
}
