package com.trainingbook.service.importer;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.math.BigDecimal;
import java.time.DayOfWeek;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class XlsxPlanningSpreadsheetParserTest {

    private final XlsxPlanningSpreadsheetParser parser = new XlsxPlanningSpreadsheetParser();

    @Test
    void readsThePublishedTemplateAsSevenCompatibleWeeks() throws Exception {
        try (var input = Files.newInputStream(Path.of(".codex/Planilha_de_exemplo.xlsx"))) {
            var data = parser.parse(input);
            assertEquals(7, data.weeksFound());
            assertEquals(1, data.getSessionCount());
            assertEquals(1, data.getExerciseCount());
            assertEquals(3, data.sessions().getFirst().exercises().getFirst().weeklySets().get(0).size());
        }
    }

    @Test
    void keepsReadingTheLegacyWeeklyTextFormat() throws Exception {
        try (var workbook = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = workbook.createSheet("Legado");
            sheet.createRow(0).createCell(0).setCellValue("SEGUNDA-FEIRA: Treino A");
            var header = sheet.createRow(1);
            String[] headers = {"#", "Categoria", "Exercício", "Prescrição", "Semana 1"};
            for (int i = 0; i < headers.length; i++) header.createCell(i).setCellValue(headers[i]);
            var row = sheet.createRow(2);
            row.createCell(0).setCellValue(1);
            row.createCell(1).setCellValue("Pernas");
            row.createCell(2).setCellValue("Agachamento");
            row.createCell(3).setCellValue("3 séries de 8 reps");
            row.createCell(4).setCellValue("72,5 kg x 8 reps");
            workbook.write(output);

            var data = parser.parse(new ByteArrayInputStream(output.toByteArray()));
            assertEquals(1, data.weeksFound());
            assertEquals("72,5 kg x 8 reps", data.sessions().getFirst().exercises().getFirst().weekDetails().getFirst());
            assertEquals("Pernas", data.sessions().getFirst().exercises().getFirst().category());
        }
    }

    @Test
    void parsesStructuredSetsAcrossWeeksAndPreservesDecimalLoads() throws Exception {
        var data = parse(workbook(
                row("Segunda-feira", "Treino A", "Pernas", "Agachamento", 3, "8–10", 70, "Técnica", 1, 1, 72.5, 10, 8.5, ""),
                row("Segunda-feira", "Treino A", "Pernas", "Agachamento", 3, "8–10", 70, "Técnica", 1, 2, 70, 9, 9, ""),
                row("Segunda-feira", "Treino A", "Pernas", "Agachamento", 3, "8–10", 70, "Técnica", 2, 1, null, null, null, "Descanso")
        ));

        assertEquals(2, data.weeksFound());
        var session = data.sessions().getFirst();
        assertEquals("Treino A", session.name());
        assertEquals(DayOfWeek.MONDAY, session.dayOfWeek());
        var exercise = session.exercises().getFirst();
        assertEquals("Agachamento", exercise.name());
        assertEquals("Pernas", exercise.category());
        assertEquals(3, exercise.prescribedSets());
        assertEquals("8–10", exercise.prescribedRepetitions());
        assertEquals(new BigDecimal("70"), exercise.prescribedLoadKg());
        assertEquals("Técnica", exercise.prescriptionNotes());
        assertEquals(2, exercise.weeklySets().size());
        assertEquals(2, exercise.weeklySets().get(0).size());
        assertEquals(1, exercise.weeklySets().get(0).get(0).setNumber());
        assertEquals(new BigDecimal("72.5"), exercise.weeklySets().get(0).getFirst().loadKg());
        assertEquals(10, exercise.weeklySets().get(0).getFirst().repetitions());
        assertEquals(new BigDecimal("8.5"), exercise.weeklySets().get(0).getFirst().rpe());
        assertEquals("", exercise.weeklySets().get(0).getFirst().notes());
        assertEquals(new BigDecimal("70"), exercise.weeklySets().get(0).get(1).loadKg());
        assertEquals(9, exercise.weeklySets().get(0).get(1).repetitions());
        assertEquals(new BigDecimal("9"), exercise.weeklySets().get(0).get(1).rpe());
        assertEquals(2, exercise.weeklySets().get(0).get(1).setNumber());
        assertEquals("", exercise.weeklySets().get(0).get(1).notes());
        assertEquals(1, exercise.weeklySets().get(1).getFirst().setNumber());
        assertNull(exercise.weeklySets().get(1).getFirst().loadKg());
        assertNull(exercise.weeklySets().get(1).getFirst().repetitions());
        assertNull(exercise.weeklySets().get(1).getFirst().rpe());
        assertEquals("Descanso", exercise.weeklySets().get(1).getFirst().notes());
    }

    @Test
    void rejectsPartialExecutionAndOutOfRangeRpeWithRowContext() {
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, 60, null, null, "")
        )));
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, 60, 8, 11, "")
        )));
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, 60.1234, 8, 8, "")
        )));
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, 60, 8, 8.55, "")
        )));
    }

    @Test
    void acceptsDifferentSetCountsAndLeavesUnperformedSetsEmpty() throws Exception {
        var data = parse(workbook(
                row("Quarta-feira", "Treino B", "Costas", "Remada", 3, "8", null, "", 1, 1, 40, 8, 7, ""),
                row("Quarta-feira", "Treino B", "Costas", "Remada", 3, "8", null, "", 1, 2, null, null, null, ""),
                row("Quarta-feira", "Treino B", "Costas", "Remada", 3, "8", null, "", 1, 3, 35, 7, 9, ""),
                row("Quarta-feira", "Treino B", "Costas", "Remada", 3, "8", null, "", 1, 4, 30, 6, 10, "Extra")
        ));
        var sets = data.sessions().getFirst().exercises().getFirst().weeklySets().getFirst();
        assertEquals(4, sets.size());
        assertNull(sets.get(1).repetitions());
        assertEquals("Extra", sets.get(3).notes());
    }

    @Test
    void rejectsMissingWeekRowsAndDuplicateSetNumbers() {
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, null, null, null, ""),
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 3, 1, null, null, null, "")
        )));
        assertThrows(IllegalArgumentException.class, () -> parse(workbook(
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, null, null, null, ""),
                row("Segunda-feira", "Treino A", "", "Supino", 3, "8", null, "", 1, 1, null, null, null, "")
        )));
    }

    private byte[] workbook(Object[]... dataRows) throws Exception {
        try (var workbook = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = workbook.createSheet("Treino");
            var headers = new String[]{"Dia", "Sessão", "Categoria", "Exercício", "Séries prescritas", "Repetições prescritas",
                    "Carga prescrita (kg)", "Notas da prescrição", "Semana", "Série", "Carga executada (kg)",
                    "Repetições executadas", "RPE", "Observações da execução"};
            var header = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) header.createCell(i).setCellValue(headers[i]);
            for (int rowIndex = 0; rowIndex < dataRows.length; rowIndex++) {
                var row = sheet.createRow(rowIndex + 1);
                for (int column = 0; column < dataRows[rowIndex].length; column++) {
                    Object value = dataRows[rowIndex][column];
                    if (value instanceof Number number) row.createCell(column).setCellValue(number.doubleValue());
                    else if (value != null) row.createCell(column).setCellValue(value.toString());
                }
            }
            workbook.write(output);
            return output.toByteArray();
        }
    }

    private Object[] row(Object... values) { return values; }

    private SpreadsheetPreviewData parse(byte[] bytes) {
        return parser.parse(new ByteArrayInputStream(bytes));
    }
}
