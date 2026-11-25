package com.trainingbook.service;

import com.trainingbook.dominio.Exercise;
import com.trainingbook.dominio.ExecutedSet;
import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.PlanningWeek;
import com.trainingbook.dominio.TrainingSession;
import com.trainingbook.dominio.User;
import com.trainingbook.repository.PlanningRepository;
import com.trainingbook.resource.dto.PlanningDtos.ExerciseRequest;
import com.trainingbook.resource.dto.PlanningDtos.ExerciseResponse;
import com.trainingbook.resource.dto.PlanningDtos.ExecutedSetRequest;
import com.trainingbook.resource.dto.PlanningDtos.ExecutedSetResponse;
import com.trainingbook.resource.dto.PlanningDtos.LoadProgressionResponse;
import com.trainingbook.resource.dto.PlanningDtos.ManualSessionBatchRequest;
import com.trainingbook.resource.dto.PlanningDtos.PlanningRequest;
import com.trainingbook.resource.dto.PlanningDtos.PlanningResponse;
import com.trainingbook.resource.dto.PlanningDtos.SessionCompletionRequest;
import com.trainingbook.resource.dto.PlanningDtos.SessionRequest;
import com.trainingbook.resource.dto.PlanningDtos.SessionResponse;
import com.trainingbook.resource.dto.PlanningDtos.TrainingMetricsResponse;
import com.trainingbook.resource.dto.PlanningDtos.SpreadsheetImportPreviewResponse;
import com.trainingbook.resource.dto.PlanningDtos.WeekRequest;
import com.trainingbook.resource.dto.PlanningDtos.WeekResponse;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import java.util.List;
import java.util.HashSet;
import java.util.UUID;

@ApplicationScoped
public class PlanningService {

    private final PlanningRepository repository;
    private final SpreadsheetImportService spreadsheetImportService;
    private final LoadProgressionService loadProgressionService;
    private final CurrentUserService currentUserService;
    private final TrainingMetricsService trainingMetricsService;

    public PlanningService(
            PlanningRepository repository,
            SpreadsheetImportService spreadsheetImportService,
            LoadProgressionService loadProgressionService,
            CurrentUserService currentUserService,
            TrainingMetricsService trainingMetricsService
    ) {
        this.repository = repository;
        this.spreadsheetImportService = spreadsheetImportService;
        this.loadProgressionService = loadProgressionService;
        this.currentUserService = currentUserService;
        this.trainingMetricsService = trainingMetricsService;
    }

    @Transactional
    public List<PlanningResponse> list(String title) {
        User user = currentUserService.requireUser();
        return repository.listByTitleAndOwner(title, user).stream().map(this::toResponse).toList();
    }

    @Transactional
    public PlanningResponse find(UUID planningId) {
        User user = currentUserService.requireUser();
        return toResponse(requirePlanning(planningId, user));
    }

    @Transactional
    public PlanningResponse create(PlanningRequest request) {
        User user = currentUserService.requireUser();
        Planning planning = new Planning(user, request.title(), request.description(), request.numberOfWeeks());
        repository.persist(planning);
        return toResponse(planning);
    }

    @Transactional
    public PlanningResponse update(UUID planningId, PlanningRequest request) {
        User user = currentUserService.requireUser();
        Planning planning = requirePlanning(planningId, user);
        planning.updateDetails(request.title(), request.description(), request.numberOfWeeks());
        return toResponse(planning);
    }

    @Transactional
    public void delete(UUID planningId) {
        User user = currentUserService.requireUser();
        if (!repository.deleteByIdAndOwner(planningId, user)) {
            throw new NotFoundException("Planning not found.");
        }
    }

    @Transactional
    public WeekResponse updateWeek(UUID planningId, UUID weekId, WeekRequest request) {
        User user = currentUserService.requireUser();
        Planning planning = requirePlanning(planningId, user);
        PlanningWeek week = requireWeek(planning, weekId);
        week.setPhase(request.phase());
        return toResponse(week);
    }

    @Transactional
    public SessionResponse createSession(UUID planningId, UUID weekId, SessionRequest request) {
        User user = currentUserService.requireUser();
        PlanningWeek week = requireWeek(requirePlanning(planningId, user), weekId);
        TrainingSession session = new TrainingSession(request.name(), request.dayOfWeek());
        week.getSessions().add(session);
        repository.flush();
        return toResponse(session);
    }

    @Transactional
    public List<SessionResponse> createSessionsWithExercises(UUID planningId, ManualSessionBatchRequest request) {
        if (request == null || request.weekIds() == null || request.weekIds().isEmpty()) {
            throw new IllegalArgumentException("Select at least one planning week.");
        }
        if (request.exercises() == null || request.exercises().isEmpty()) {
            throw new IllegalArgumentException("Add at least one exercise to the session.");
        }
        if (new HashSet<>(request.weekIds()).size() != request.weekIds().size()) {
            throw new IllegalArgumentException("Planning weeks must be unique.");
        }

        User user = currentUserService.requireUser();
        Planning planning = requirePlanning(planningId, user);
        List<PlanningWeek> weeks = request.weekIds().stream()
                .map(weekId -> requireWeek(planning, weekId))
                .toList();

        List<SessionResponse> created = weeks.stream().map(week -> {
            TrainingSession session = new TrainingSession(request.name(), request.dayOfWeek());
            request.exercises().stream().map(this::toExercise).forEach(session.getExercises()::add);
            week.getSessions().add(session);
            return toResponse(session);
        }).toList();
        repository.flush();
        return created;
    }

    @Transactional
    public SessionResponse updateSession(
            UUID planningId,
            UUID weekId,
            UUID sessionId,
            SessionRequest request
    ) {
        User user = currentUserService.requireUser();
        TrainingSession session = requireSession(requireWeek(requirePlanning(planningId, user), weekId), sessionId);
        session.update(request.name(), request.dayOfWeek());
        return toResponse(session);
    }

    @Transactional
    public void deleteSession(UUID planningId, UUID weekId, UUID sessionId) {
        User user = currentUserService.requireUser();
        PlanningWeek week = requireWeek(requirePlanning(planningId, user), weekId);
        if (!week.getSessions().removeIf(session -> session.getId().equals(sessionId))) {
            throw new NotFoundException("Training session not found.");
        }
    }

    @Transactional
    public ExerciseResponse createExercise(
            UUID planningId,
            UUID weekId,
            UUID sessionId,
            ExerciseRequest request
    ) {
        User user = currentUserService.requireUser();
        TrainingSession session = requireSession(requireWeek(requirePlanning(planningId, user), weekId), sessionId);
        Exercise exercise = new Exercise(
                request.name(),
                request.sets(),
                request.repetitions(),
                request.load(),
                request.notes()
        );
        exercise.updateDetails(request.category(), request.prescription(), request.prescribedLoadKg(), toExecutedSets(request.executedSets()));
        session.getExercises().add(exercise);
        repository.flush();
        return toResponse(exercise);
    }

    @Transactional
    public ExerciseResponse updateExercise(
            UUID planningId,
            UUID weekId,
            UUID sessionId,
            UUID exerciseId,
            ExerciseRequest request
    ) {
        User user = currentUserService.requireUser();
        TrainingSession session = requireSession(requireWeek(requirePlanning(planningId, user), weekId), sessionId);
        Exercise exercise = requireExercise(session, exerciseId);
        exercise.update(request.name(), request.sets(), request.repetitions(), request.load(), request.notes());
        if (request.category() != null || request.prescription() != null || request.prescribedLoadKg() != null || request.executedSets() != null) {
            exercise.updateDetails(request.category(), request.prescription(), request.prescribedLoadKg(), toExecutedSets(request.executedSets()));
        }
        return toResponse(exercise);
    }

    @Transactional
    public void deleteExercise(UUID planningId, UUID weekId, UUID sessionId, UUID exerciseId) {
        User user = currentUserService.requireUser();
        TrainingSession session = requireSession(requireWeek(requirePlanning(planningId, user), weekId), sessionId);
        if (!session.getExercises().removeIf(exercise -> exercise.getId().equals(exerciseId))) {
            throw new NotFoundException("Exercise not found.");
        }
    }

    @Transactional
    public SessionResponse updateSessionCompletion(
            UUID planningId,
            UUID weekId,
            UUID sessionId,
            SessionCompletionRequest request
    ) {
        if (request.completed() == null) {
            throw new IllegalArgumentException("Session completion is required.");
        }
        User user = currentUserService.requireUser();
        TrainingSession session = requireSession(requireWeek(requirePlanning(planningId, user), weekId), sessionId);
        session.setCompleted(request.completed());
        return toResponse(session);
    }

    @Transactional
    public SpreadsheetImportPreviewResponse previewSpreadsheetImport(UUID planningId, FileUpload fileUpload) {
        User user = currentUserService.requireUser();
        return spreadsheetImportService.preview(requirePlanning(planningId, user), fileUpload);
    }

    @Transactional
    public PlanningResponse importSpreadsheet(UUID planningId, FileUpload fileUpload) {
        User user = currentUserService.requireUser();
        Planning planning = requirePlanning(planningId, user);
        spreadsheetImportService.importSpreadsheet(planning, fileUpload);
        return toResponse(planning);
    }

    @Transactional
    public LoadProgressionResponse getLoadProgression(UUID planningId) {
        User user = currentUserService.requireUser();
        return loadProgressionService.buildProgression(requirePlanning(planningId, user));
    }

    @Transactional
    public TrainingMetricsResponse getTrainingMetrics(UUID planningId) {
        User user = currentUserService.requireUser();
        return trainingMetricsService.buildMetrics(requirePlanning(planningId, user));
    }

    private Planning requirePlanning(UUID id, User user) {
        return repository.findByIdAndOwner(id, user).orElseThrow(() -> new NotFoundException("Planning not found."));
    }

    private PlanningWeek requireWeek(Planning planning, UUID id) {
        return planning.getWeeks().stream()
                .filter(week -> week.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Planning week not found."));
    }

    private TrainingSession requireSession(PlanningWeek week, UUID id) {
        return week.getSessions().stream()
                .filter(session -> session.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Training session not found."));
    }

    private Exercise requireExercise(TrainingSession session, UUID id) {
        return session.getExercises().stream()
                .filter(exercise -> exercise.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Exercise not found."));
    }

    private PlanningResponse toResponse(Planning planning) {
        return new PlanningResponse(
                planning.getId(),
                planning.getTitle(),
                planning.getDescription(),
                planning.getNumberOfWeeks(),
                planning.getTotalSessions(),
                planning.getCompletedSessions(),
                planning.getProgressPercentage(),
                planning.getWeeks().stream().map(this::toResponse).toList()
        );
    }

    private WeekResponse toResponse(PlanningWeek week) {
        return new WeekResponse(
                week.getId(),
                week.getWeekNumber(),
                week.getPhase(),
                week.getSessions().stream().map(this::toResponse).toList()
        );
    }

    private SessionResponse toResponse(TrainingSession session) {
        return new SessionResponse(
                session.getId(),
                session.getName(),
                session.getDayOfWeek(),
                session.isCompleted(),
                session.getExercises().stream().map(this::toResponse).toList()
        );
    }

    private ExerciseResponse toResponse(Exercise exercise) {
        return new ExerciseResponse(
                exercise.getId(),
                exercise.getName(),
                exercise.getSets(),
                exercise.getRepetitions(),
                exercise.getLoad(),
                exercise.getNotes(),
                exercise.getCategory(),
                exercise.getPrescription(),
                exercise.getPrescribedLoadKg(),
                exercise.getExecutedSets().stream().map(set -> new ExecutedSetResponse(
                        set.getId(), set.getSetNumber(), set.getLoadKg(), set.getRepetitions(), set.getRpe(), set.getNotes()
                )).toList()
        );
    }

    private List<ExecutedSet> toExecutedSets(List<ExecutedSetRequest> sets) {
        if (sets == null) return List.of();
        return sets.stream().map(set -> new ExecutedSet(
                set.setNumber(), set.loadKg(), set.repetitions(), set.rpe(), set.notes()
        )).toList();
    }

    private Exercise toExercise(ExerciseRequest request) {
        Exercise exercise = new Exercise(
                request.name(), request.sets(), request.repetitions(), request.load(), request.notes()
        );
        if (request.category() != null || request.prescription() != null || request.prescribedLoadKg() != null || request.executedSets() != null) {
            exercise.updateDetails(request.category(), request.prescription(), request.prescribedLoadKg(), toExecutedSets(request.executedSets()));
        }
        return exercise;
    }
}
