package com.trainingbook.service.importer;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import jakarta.enterprise.context.ApplicationScoped;

import java.io.IOException;
import java.io.InputStream;
import java.time.DayOfWeek;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Comparator;
import java.util.regex.Pattern;

@ApplicationScoped
public class XlsxPlanningSpreadsheetParser {

    private static final Pattern WEEK_HEADER = Pattern.compile("SEMANA\\s+\\d+");
    private static final Map<String, DayOfWeek> DAYS = Map.ofEntries(
            Map.entry("SEGUNDA-FEIRA", DayOfWeek.MONDAY),
            Map.entry("SEGUNDA FEIRA", DayOfWeek.MONDAY),
            Map.entry("TERCA-FEIRA", DayOfWeek.TUESDAY),
            Map.entry("TERCA FEIRA", DayOfWeek.TUESDAY),
            Map.entry("QUARTA-FEIRA", DayOfWeek.WEDNESDAY),
            Map.entry("QUARTA FEIRA", DayOfWeek.WEDNESDAY),
            Map.entry("QUINTA-FEIRA", DayOfWeek.THURSDAY),
            Map.entry("QUINTA FEIRA", DayOfWeek.THURSDAY),
            Map.entry("SEXTA-FEIRA", DayOfWeek.FRIDAY),
            Map.entry("SEXTA FEIRA", DayOfWeek.FRIDAY),
            Map.entry("SABADO", DayOfWeek.SATURDAY),
            Map.entry("DOMINGO", DayOfWeek.SUNDAY)
    );

    public SpreadsheetPreviewData parse(InputStream inputStream) {
        try (Workbook workbook = WorkbookFactory.create(inputStream)) {
            return parse(workbook.getSheetAt(0));
        } catch (IOException exception) {
            throw new IllegalArgumentException("Invalid spreadsheet file.");
        }
    }

    private SpreadsheetPreviewData parse(Sheet sheet) {
        DataFormatter formatter = new DataFormatter(Locale.ROOT);
        List<ImportedSessionTemplate> sessions = new ArrayList<>();
        List<String> alerts = new ArrayList<>();
        HeaderContext header = null;
        SessionSeed currentSession = null;
        boolean anyWeekDetailFilled = false;

        for (Row row : sheet) {
            String firstCell = read(row, 0, formatter);
            if (firstCell.isBlank()) {
                continue;
            }

            DayOfWeek dayOfWeek = resolveDayOfWeek(firstCell);
            if (dayOfWeek != null) {
                if (currentSession != null && header != null) {
                    sessions.add(currentSession.toTemplate());
                }
                currentSession = new SessionSeed(resolveSessionName(firstCell), dayOfWeek);
                header = null;
                continue;
            }

            if (currentSession == null) {
                continue;
            }

            if (header == null) {
                header = resolveHeader(row, formatter);
                continue;
            }

            if (read(row, header.exerciseColumn(), formatter).isBlank()
                    && read(row, header.prescriptionColumn(), formatter).isBlank()) {
                continue;
            }

            List<String> weekDetails = new ArrayList<>();
            for (Integer weekColumn : header.weekColumns()) {
                String value = read(row, weekColumn, formatter);
                weekDetails.add(value);
                anyWeekDetailFilled = anyWeekDetailFilled || !value.isBlank();
            }
            currentSession.addExercise(new ImportedExerciseTemplate(
                    read(row, header.exerciseColumn(), formatter),
                    read(row, header.categoryColumn(), formatter),
                    read(row, header.prescriptionColumn(), formatter),
                    List.copyOf(weekDetails)
            ));
        }

        if (currentSession != null && header != null) {
            sessions.add(currentSession.toTemplate());
        }

        if (sessions.isEmpty()) {
            throw new IllegalArgumentException("Spreadsheet format not recognized.");
        }
        int weeksFound = sessions.stream()
                .findFirst()
                .map(session -> session.exercises().stream().findFirst().map(exercise -> exercise.weekDetails().size()).orElse(0))
                .orElse(0);
        if (weeksFound == 0) {
            throw new IllegalArgumentException("Spreadsheet must contain week columns.");
        }
        if (!anyWeekDetailFilled) {
            alerts.add("As colunas de semanas estao vazias; apenas categoria e prescricao serao importadas nas observacoes.");
        }
        return new SpreadsheetPreviewData(weeksFound, List.copyOf(sessions), List.copyOf(alerts));
    }

    private HeaderContext resolveHeader(Row row, DataFormatter formatter) {
        Map<String, Integer> columns = new LinkedHashMap<>();
        for (Cell cell : row) {
            String value = normalize(formatter.formatCellValue(cell));
            if (!value.isBlank()) {
                columns.put(value, cell.getColumnIndex());
            }
        }

        Integer categoryColumn = columns.get("CATEGORIA");
        Integer exerciseColumn = columns.get("EXERCICIO");
        Integer prescriptionColumn = columns.get("PRESCRICAO");
        if (categoryColumn == null || exerciseColumn == null || prescriptionColumn == null) {
            throw new IllegalArgumentException("Spreadsheet format not recognized.");
        }

        List<Integer> weekColumns = columns.entrySet().stream()
                .filter(entry -> WEEK_HEADER.matcher(entry.getKey()).matches())
                .sorted(Comparator.comparingInt(entry -> weekNumber(entry.getKey())))
                .map(Map.Entry::getValue)
                .toList();
        if (weekColumns.isEmpty()) {
            throw new IllegalArgumentException("Spreadsheet must contain week columns.");
        }
        return new HeaderContext(categoryColumn, exerciseColumn, prescriptionColumn, weekColumns);
    }

    private DayOfWeek resolveDayOfWeek(String value) {
        String normalized = normalize(value);
        return DAYS.entrySet().stream()
                .filter(entry -> normalized.startsWith(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(null);
    }

    private String resolveSessionName(String header) {
        String[] parts = header.split(":", 2);
        if (parts.length == 2 && !parts[1].isBlank()) {
            return parts[1].trim();
        }
        return header.trim();
    }

    private String read(Row row, int column, DataFormatter formatter) {
        Cell cell = row.getCell(column, Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
        if (cell == null) {
            return "";
        }
        return formatter.formatCellValue(cell).trim();
    }

    private String normalize(String value) {
        return Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .trim();
    }

    private int weekNumber(String header) {
        return Integer.parseInt(header.replaceFirst("^SEMANA\\s+", ""));
    }

    private record HeaderContext(
            int categoryColumn,
            int exerciseColumn,
            int prescriptionColumn,
            List<Integer> weekColumns
    ) {
    }

    private static final class SessionSeed {
        private final String name;
        private final DayOfWeek dayOfWeek;
        private final List<ImportedExerciseTemplate> exercises = new ArrayList<>();

        private SessionSeed(String name, DayOfWeek dayOfWeek) {
            this.name = name;
            this.dayOfWeek = dayOfWeek;
        }

        private void addExercise(ImportedExerciseTemplate exercise) {
            if (exercise.name() == null || exercise.name().isBlank()) {
                throw new IllegalArgumentException("Spreadsheet exercise name is required.");
            }
            if (exercise.prescription() == null || exercise.prescription().isBlank()) {
                throw new IllegalArgumentException("Spreadsheet exercise prescription is required.");
            }
            exercises.add(exercise);
        }

        private ImportedSessionTemplate toTemplate() {
            if (exercises.isEmpty()) {
                throw new IllegalArgumentException("Each imported session must contain at least one exercise.");
            }
            return new ImportedSessionTemplate(name, dayOfWeek, List.copyOf(exercises));
        }
    }
}
