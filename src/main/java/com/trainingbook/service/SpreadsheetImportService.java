package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.ExecutedSet;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.TrainingSession;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportExerciseResponse;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportSetResponse;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportPreviewResponse;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportSessionResponse;
import com.trainingbook.service.importer.ImportedExerciseTemplate;
import com.trainingbook.service.importer.ImportedSessionTemplate;
import com.trainingbook.service.importer.SpreadsheetPreviewData;
import com.trainingbook.service.importer.XlsxPlanningSpreadsheetParser;
import jakarta.enterprise.context.ApplicationScoped;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.math.BigDecimal;

@ApplicationScoped
public class SpreadsheetImportService {

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Pattern WEEKLY_LOAD_PATTERN = Pattern.compile(
            "^\\s*(?:carga\\s*[:=]\\s*)?(\\d+(?:[.,]\\d+)?)\\s*(kg)?(?:\\s*(?:x|×|\\||;|,)\\s*.*)?$",
            Pattern.CASE_INSENSITIVE
    );

    private final XlsxPlanningSpreadsheetParser parser;

    public SpreadsheetImportService(XlsxPlanningSpreadsheetParser parser) {
        this.parser = parser;
    }

    public SpreadsheetImportPreviewResponse preview(Planning planning, FileUpload fileUpload) {
        SpreadsheetPreviewData preview = parse(fileUpload);
        return toResponse(planning, preview);
    }

    public void importSpreadsheet(Planning planning, FileUpload fileUpload) {
        SpreadsheetPreviewData preview = parse(fileUpload);
        if (!preview.isCompatibleWith(planning.getNumberOfWeeks())) {
            throw new IllegalArgumentException("Spreadsheet week count must match the planning weeks.");
        }

        for (int weekIndex = 0; weekIndex < planning.getWeeks().size(); weekIndex++) {
            List<TrainingSession> sessions = buildSessionsForWeek(preview.sessions(), weekIndex);
            planning.getWeeks().get(weekIndex).replaceSessions(sessions);
        }
    }

    private SpreadsheetImportPreviewResponse toResponse(Planning planning, SpreadsheetPreviewData preview) {
        List<String> alerts = new ArrayList<>(preview.alerts());
        long unrecognizedWeeklyValues = preview.sessions().stream()
                .flatMap(session -> session.exercises().stream())
                .flatMap(exercise -> exercise.weekDetails().stream())
                .filter(value -> value != null && !value.isBlank() && extractNumericLoad(value) == null)
                .count();
        if (unrecognizedWeeklyValues > 0) {
            alerts.add(unrecognizedWeeklyValues + " valor(es) semanal(is) da planilha antiga serão preservados nas observações, mas não entrarão na métrica de carga. Para corrigir, use o modelo XLSX atual e preencha carga e repetições executadas em colunas próprias. Se usar o formato antigo, registre valores como '80 kg x 8 reps'.");
        }

        List<SpreadsheetImportSessionResponse> sessions = preview.sessions().stream()
                .map(session -> new SpreadsheetImportSessionResponse(
                        session.name(),
                        session.dayOfWeek(),
                        session.exercises().size(),
                        session.exercises().stream()
                                .map(exercise -> new SpreadsheetImportExerciseResponse(
                                        exercise.name(),
                                        exercise.category(),
                                        formatPrescription(exercise),
                                        exercise.weekDetails(),
                                        exercise.weeklySets().stream().map(sets -> sets.stream()
                                                .map(set -> new SpreadsheetImportSetResponse(set.setNumber(), set.loadKg(), set.repetitions(), set.rpe(), set.notes()))
                                                .toList()).toList()
                                ))
                                .toList()
                ))
                .toList();

        return new SpreadsheetImportPreviewResponse(
                preview.isCompatibleWith(planning.getNumberOfWeeks()),
                planning.getNumberOfWeeks(),
                preview.weeksFound(),
                preview.getSessionCount(),
                preview.getExerciseCount(),
                List.copyOf(alerts),
                sessions
        );
    }

    private SpreadsheetPreviewData parse(FileUpload fileUpload) {
        validate(fileUpload);
        try (InputStream inputStream = Files.newInputStream(fileUpload.uploadedFile())) {
            return parser.parse(inputStream);
        } catch (IOException exception) {
            throw new IllegalArgumentException("Could not read uploaded spreadsheet.");
        }
    }

    private void validate(FileUpload fileUpload) {
        if (fileUpload == null) {
            throw new IllegalArgumentException("Spreadsheet file is required.");
        }
        String fileName = fileUpload.fileName();
        if (fileName == null || !fileName.toLowerCase().endsWith(".xlsx")) {
            throw new IllegalArgumentException("Only .xlsx files are supported.");
        }
        if (fileUpload.size() <= 0) {
            throw new IllegalArgumentException("Spreadsheet file is empty.");
        }
        if (fileUpload.size() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Spreadsheet file must be at most 5 MB.");
        }
    }

    private List<TrainingSession> buildSessionsForWeek(List<ImportedSessionTemplate> templates, int weekIndex) {
        List<TrainingSession> sessions = new ArrayList<>();
        for (ImportedSessionTemplate template : templates) {
            TrainingSession session = new TrainingSession(template.name(), template.dayOfWeek());
            session.setCompleted(false);
            template.exercises().forEach(exercise -> session.getExercises().add(buildExerciseForWeek(exercise, weekIndex)));
            sessions.add(session);
        }
        return sessions;
    }

    Exercise buildExerciseForWeek(ImportedExerciseTemplate exercise, int weekIndex) {
        if (!exercise.weeklySets().isEmpty()) {
            List<ExecutedSet> executedSets = exercise.weeklySets().get(weekIndex).stream()
                    .map(set -> new ExecutedSet(set.setNumber(), set.loadKg(), set.repetitions(), set.rpe(), set.notes()))
                    .toList();
            List<BigDecimal> recordedLoads = executedSets.stream().map(ExecutedSet::getLoadKg)
                    .filter(java.util.Objects::nonNull).toList();
            String averageLoad = recordedLoads.isEmpty() ? null : recordedLoads.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                    .divide(BigDecimal.valueOf(recordedLoads.size()), 3, java.math.RoundingMode.HALF_UP)
                    .stripTrailingZeros().toPlainString() + " kg";
            Integer prescribedRepetitions = optionalPositiveInt(exercise.prescribedRepetitions());
            return Exercise.imported(exercise.name(), exercise.prescribedSets(), prescribedRepetitions,
                    averageLoad, exercise.prescriptionNotes(), exercise.category(), formatPrescription(exercise),
                    exercise.prescribedLoadKg(), executedSets);
        }
        String weekDetail = weekIndex < exercise.weekDetails().size() ? exercise.weekDetails().get(weekIndex) : "";
        return Exercise.imported(
                exercise.name(),
                null, null,
                extractNumericLoad(weekDetail),
                buildNotes(exercise, weekIndex),
                exercise.category(), exercise.prescribedRepetitions(), null, List.of()
        );
    }

    static String extractNumericLoad(String weeklyDetail) {
        if (weeklyDetail == null || weeklyDetail.isBlank()) {
            return null;
        }
        Matcher matcher = WEEKLY_LOAD_PATTERN.matcher(weeklyDetail.trim());
        if (!matcher.matches()) {
            return null;
        }
        return matcher.group(1).replace(',', '.') + (matcher.group(2) == null ? "" : " kg");
    }

    private String buildNotes(ImportedExerciseTemplate exercise, int weekIndex) {
        List<String> lines = new ArrayList<>();
        if (exercise.category() != null && !exercise.category().isBlank()) {
            lines.add("Categoria: " + exercise.category().trim());
        }
        lines.add("Prescricao: " + formatPrescription(exercise).trim());
        String weekDetail = weekIndex < exercise.weekDetails().size() ? exercise.weekDetails().get(weekIndex) : "";
        if (weekDetail != null && !weekDetail.isBlank()) {
            lines.add("Semana " + (weekIndex + 1) + ": " + weekDetail.trim());
        }
        return String.join("\n", lines);
    }

    private String formatPrescription(ImportedExerciseTemplate exercise) {
        if (exercise.prescribedSets() == null) return exercise.prescribedRepetitions() == null ? "" : exercise.prescribedRepetitions();
        String text = exercise.prescribedSets() + " x " + exercise.prescribedRepetitions();
        if (exercise.prescribedLoadKg() != null) text += " @ " + exercise.prescribedLoadKg().stripTrailingZeros().toPlainString() + " kg";
        if (exercise.prescriptionNotes() != null && !exercise.prescriptionNotes().isBlank()) text += " — " + exercise.prescriptionNotes();
        return text;
    }

    private Integer optionalPositiveInt(String value) {
        if (value == null || !value.trim().matches("\\d+")) return null;
        try {
            int parsed = Integer.parseInt(value.trim());
            return parsed > 0 ? parsed : null;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
