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
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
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
            Sheet sheet = workbook.getSheetAt(0);
            return findStructuredHeader(sheet) == null ? parseLegacy(sheet) : parseStructured(sheet, findStructuredHeader(sheet));
        } catch (IOException exception) {
            throw new IllegalArgumentException("Invalid spreadsheet file.");
        }
    }

    private SpreadsheetPreviewData parseLegacy(Sheet sheet) {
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
            alerts.add("As colunas de semanas estão vazias. Preencha a carga e as repetições executadas em cada série que realizou; sem esses valores, as métricas de execução ficarão sem dados.");
        }
        return new SpreadsheetPreviewData(weeksFound, List.copyOf(sessions), List.copyOf(alerts));
    }

    private SpreadsheetPreviewData parseStructured(Sheet sheet, Row headerRow) {
        DataFormatter formatter = new DataFormatter(Locale.ROOT);
        Map<String, Integer> columns = new HashMap<>();
        for (Cell cell : headerRow) columns.put(normalize(formatter.formatCellValue(cell)), cell.getColumnIndex());
        List<String> required = List.of("DIA", "SESSAO", "CATEGORIA", "EXERCICIO", "SERIES PRESCRITAS",
                "REPETICOES PRESCRITAS", "CARGA PRESCRITA (KG)", "NOTAS DA PRESCRICAO", "SEMANA", "SERIE",
                "CARGA EXECUTADA (KG)", "REPETICOES EXECUTADAS", "RPE", "OBSERVACOES DA EXECUCAO");
        for (String name : required) if (!columns.containsKey(name)) throw new IllegalArgumentException("Coluna obrigatoria ausente: " + name + ".");
        Map<String, SessionSeed> sessions = new LinkedHashMap<>();
        int maxWeek = 0;
        for (int i = headerRow.getRowNum() + 1; i <= sheet.getLastRowNum(); i++) {
            Row row = sheet.getRow(i);
            if (row == null || allBlank(row, formatter)) continue;
            String dayText = value(row, columns, "DIA", formatter);
            String sessionName = value(row, columns, "SESSAO", formatter);
            String exerciseName = value(row, columns, "EXERCICIO", formatter);
            int excelRow = i + 1;
            if (dayText.isBlank() || sessionName.isBlank() || exerciseName.isBlank()) {
                throw invalid(excelRow, "Dia, sessão e exercício são obrigatórios");
            }
            DayOfWeek day = resolveDayOfWeek(dayText);
            if (day == null) throw invalid(excelRow, "Dia da semana inválido: " + dayText);
            int week = integerCell(row, columns.get("SEMANA"), formatter, excelRow, "Semana", false);
            int setNumber = integerCell(row, columns.get("SERIE"), formatter, excelRow, "Série", false);
            int sets = integerCell(row, columns.get("SERIES PRESCRITAS"), formatter, excelRow, "Séries prescritas", false);
            if (week < 1 || setNumber < 1 || sets < 1) throw invalid(excelRow, "Semana, série e séries prescritas devem ser maiores que zero");
            String prescriptionReps = value(row, columns, "REPETICOES PRESCRITAS", formatter);
            if (prescriptionReps.isBlank()) throw invalid(excelRow, "Repetições prescritas são obrigatórias");
            BigDecimal prescribedLoad = decimalCell(row, columns.get("CARGA PRESCRITA (KG)"), formatter, excelRow, "Carga prescrita");
            if (prescribedLoad != null && prescribedLoad.signum() <= 0) throw invalid(excelRow, "Carga prescrita deve ser maior que zero");
            if (prescribedLoad != null) validatePrecision(prescribedLoad, 3, excelRow, "Carga prescrita");
            BigDecimal load = decimalCell(row, columns.get("CARGA EXECUTADA (KG)"), formatter, excelRow, "Carga executada");
            Integer reps = optionalIntegerCell(row, columns.get("REPETICOES EXECUTADAS"), formatter, excelRow, "Repetições executadas");
            BigDecimal rpe = decimalCell(row, columns.get("RPE"), formatter, excelRow, "RPE");
            if ((load == null) != (reps == null)) throw invalid(excelRow, "Carga e repetições executadas precisam ser preenchidas juntas");
            if (load != null && load.signum() <= 0) throw invalid(excelRow, "Carga executada deve ser maior que zero");
            if (load != null) validatePrecision(load, 3, excelRow, "Carga executada");
            if (reps != null && reps < 1) throw invalid(excelRow, "Repetições executadas devem ser maiores que zero");
            if (rpe != null && (rpe.compareTo(BigDecimal.ONE) < 0 || rpe.compareTo(BigDecimal.TEN) > 0)) throw invalid(excelRow, "RPE deve ficar entre 1 e 10");
            if (rpe != null) validatePrecision(rpe, 1, excelRow, "RPE");
            String category = value(row, columns, "CATEGORIA", formatter);
            String notes = value(row, columns, "NOTAS DA PRESCRICAO", formatter);
            String executionNotes = value(row, columns, "OBSERVACOES DA EXECUCAO", formatter);
            String sessionKey = day + "|" + sessionName.toLowerCase(Locale.ROOT);
            SessionSeed session = sessions.computeIfAbsent(sessionKey, ignored -> new SessionSeed(sessionName, day));
            String exerciseKey = exerciseName.toLowerCase(Locale.ROOT);
            StructuredExerciseSeed exercise = session.structuredExercises.get(exerciseKey);
            if (exercise == null) {
                exercise = new StructuredExerciseSeed(exerciseName, category, sets, prescriptionReps, prescribedLoad, notes);
                session.structuredExercises.put(exerciseKey, exercise);
            } else if (!exercise.matches(category, sets, prescriptionReps, prescribedLoad, notes)) {
                throw invalid(excelRow, "A prescrição do exercício diverge entre suas linhas");
            }
            if (!exercise.addSet(week, new ImportedSetTemplate(setNumber, load, reps, rpe, executionNotes))) {
                throw invalid(excelRow, "Série duplicada para este exercício e semana");
            }
            maxWeek = Math.max(maxWeek, week);
        }
        if (sessions.isEmpty()) throw new IllegalArgumentException("Planilha sem linhas de treino.");
        for (SessionSeed session : sessions.values()) {
            for (StructuredExerciseSeed exercise : session.structuredExercises.values()) {
                for (int week = 1; week <= maxWeek; week++) {
                    if (!exercise.weeks.containsKey(week)) throw new IllegalArgumentException("Semana " + week + " ausente para " + exercise.name + ".");
                }
                session.exercises.add(exercise.toTemplate(maxWeek));
            }
        }
        return new SpreadsheetPreviewData(maxWeek, sessions.values().stream().map(SessionSeed::toTemplate).toList(), List.of());
    }

    private Row findStructuredHeader(Sheet sheet) {
        DataFormatter formatter = new DataFormatter(Locale.ROOT);
        for (Row row : sheet) {
            Set<String> names = new HashSet<>();
            for (Cell cell : row) names.add(normalize(formatter.formatCellValue(cell)));
            if (names.contains("DIA") && names.contains("SESSAO") && names.contains("EXERCICIO") && names.contains("SERIES PRESCRITAS")) return row;
        }
        return null;
    }

    private boolean allBlank(Row row, DataFormatter formatter) {
        for (Cell cell : row) if (!formatter.formatCellValue(cell).isBlank()) return false;
        return true;
    }

    private String value(Row row, Map<String, Integer> columns, String name, DataFormatter formatter) {
        return read(row, columns.get(name), formatter);
    }

    private int integerCell(Row row, int column, DataFormatter formatter, int rowNumber, String label, boolean optional) {
        Integer value = optionalIntegerCell(row, column, formatter, rowNumber, label);
        if (value == null && !optional) throw invalid(rowNumber, label + " é obrigatório");
        return value == null ? 0 : value;
    }

    private Integer optionalIntegerCell(Row row, int column, DataFormatter formatter, int rowNumber, String label) {
        String raw = read(row, column, formatter);
        if (raw.isBlank()) return null;
        try {
            return new BigDecimal(raw.replace(',', '.')).intValueExact();
        } catch (NumberFormatException | ArithmeticException ex) {
            throw invalid(rowNumber, label + " deve ser um número inteiro");
        }
    }

    private BigDecimal decimalCell(Row row, int column, DataFormatter formatter, int rowNumber, String label) {
        String raw = read(row, column, formatter);
        if (raw.isBlank()) return null;
        try {
            return new BigDecimal(raw.replace(',', '.'));
        } catch (NumberFormatException ex) {
            throw invalid(rowNumber, label + " deve ser um número");
        }
    }

    private void validatePrecision(BigDecimal value, int maxScale, int row, String label) {
        BigDecimal normalized = value.stripTrailingZeros();
        if (normalized.scale() > maxScale || normalized.precision() - normalized.scale() > 5) {
            throw invalid(row, label + " excede a precisão suportada");
        }
    }

    private IllegalArgumentException invalid(int row, String message) {
        return new IllegalArgumentException("Linha " + row + ": " + message + ".");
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
        private final Map<String, StructuredExerciseSeed> structuredExercises = new LinkedHashMap<>();

        private SessionSeed(String name, DayOfWeek dayOfWeek) {
            this.name = name;
            this.dayOfWeek = dayOfWeek;
        }

        private void addExercise(ImportedExerciseTemplate exercise) {
            if (exercise.name() == null || exercise.name().isBlank()) {
                throw new IllegalArgumentException("Spreadsheet exercise name is required.");
            }
            if (exercise.prescribedRepetitions() == null || exercise.prescribedRepetitions().isBlank()) {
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

    private static final class StructuredExerciseSeed {
        private final String name;
        private final String category;
        private final int prescribedSets;
        private final String prescribedRepetitions;
        private final BigDecimal prescribedLoad;
        private final String prescriptionNotes;
        private final Map<Integer, Map<Integer, ImportedSetTemplate>> weeks = new HashMap<>();

        private StructuredExerciseSeed(String name, String category, int prescribedSets, String prescribedRepetitions,
                                       BigDecimal prescribedLoad, String prescriptionNotes) {
            this.name = name;
            this.category = category;
            this.prescribedSets = prescribedSets;
            this.prescribedRepetitions = prescribedRepetitions;
            this.prescribedLoad = prescribedLoad;
            this.prescriptionNotes = prescriptionNotes;
        }

        private boolean matches(String otherCategory, int sets, String reps, BigDecimal load, String notes) {
            return java.util.Objects.equals(category, otherCategory) && prescribedSets == sets
                    && java.util.Objects.equals(prescribedRepetitions, reps)
                    && (prescribedLoad == null ? load == null : load != null && prescribedLoad.compareTo(load) == 0)
                    && java.util.Objects.equals(prescriptionNotes, notes);
        }

        private boolean addSet(int week, ImportedSetTemplate set) {
            return weeks.computeIfAbsent(week, ignored -> new HashMap<>()).putIfAbsent(set.setNumber(), set) == null;
        }

        private ImportedExerciseTemplate toTemplate(int weekCount) {
            List<List<ImportedSetTemplate>> weeklySets = new ArrayList<>();
            for (int week = 1; week <= weekCount; week++) {
                weeklySets.add(weeks.get(week).values().stream()
                        .sorted(Comparator.comparingInt(ImportedSetTemplate::setNumber)).toList());
            }
            return new ImportedExerciseTemplate(name, category, prescribedSets, prescribedRepetitions,
                    prescribedLoad, prescriptionNotes, List.of(), List.copyOf(weeklySets));
        }
    }
}
