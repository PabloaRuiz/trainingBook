package com.trainingbook.service;

import com.trainingbook.service.importer.ImportedExerciseTemplate;
import com.trainingbook.service.importer.ImportedSetTemplate;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class SpreadsheetImportServiceTest {

    @Test
    void extractsMetricLoadFromWeeklyTrainingEntry() {
        assertEquals("80 kg", SpreadsheetImportService.extractNumericLoad("80 kg x 8 reps, RPE 8"));
        assertEquals("72.5 kg", SpreadsheetImportService.extractNumericLoad("Carga: 72,5 kg | 6 reps"));
        assertEquals("60", SpreadsheetImportService.extractNumericLoad("60 x 10 reps"));
    }

    @Test
    void leavesFreeformNotesOutOfLoadMetric() {
        assertNull(SpreadsheetImportService.extractNumericLoad("RPE 8; boa execucao"));
        assertNull(SpreadsheetImportService.extractNumericLoad("3-4 series de 6-8 repeticoes"));
        assertNull(SpreadsheetImportService.extractNumericLoad(" "));
    }

    @Test
    void averagesRecordedSetLoadsForTheWeeklyProgressionPoint() {
        var service = new SpreadsheetImportService(new com.trainingbook.service.importer.XlsxPlanningSpreadsheetParser());
        var exercise = new ImportedExerciseTemplate("Agachamento", "Pernas", 3, "8–10", null, null, List.of(), List.of(List.of(
                new ImportedSetTemplate(1, new BigDecimal("72.5"), 10, null, null),
                new ImportedSetTemplate(2, new BigDecimal("70"), 9, null, null),
                new ImportedSetTemplate(3, new BigDecimal("65"), 8, null, null)
        )));

        var imported = service.buildExerciseForWeek(exercise, 0);

        assertEquals("69.167 kg", imported.getLoad());
    }
}
