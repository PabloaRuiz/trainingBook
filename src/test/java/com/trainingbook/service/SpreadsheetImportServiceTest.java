package com.trainingbook.service;

import org.junit.jupiter.api.Test;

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
}
