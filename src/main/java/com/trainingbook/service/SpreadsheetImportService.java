package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.TrainingSession;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportExerciseResponse;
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
            alerts.add(unrecognizedWeeklyValues + " valor(es) semanal(is) serao preservados nas observacoes, mas nao entrarao na metrica de carga. Use formatos como '80 kg x 8 reps'.");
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
                                        exercise.prescription()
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

    private Exercise buildExerciseForWeek(ImportedExerciseTemplate exercise, int weekIndex) {
        String weekDetail = weekIndex < exercise.weekDetails().size() ? exercise.weekDetails().get(weekIndex) : "";
        return Exercise.imported(
                exercise.name(),
                extractNumericLoad(weekDetail),
                buildNotes(exercise, weekIndex)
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
        lines.add("Prescricao: " + exercise.prescription().trim());
        String weekDetail = weekIndex < exercise.weekDetails().size() ? exercise.weekDetails().get(weekIndex) : "";
        if (weekDetail != null && !weekDetail.isBlank()) {
            lines.add("Semana " + (weekIndex + 1) + ": " + weekDetail.trim());
        }
        return String.join("\n", lines);
    }
}
