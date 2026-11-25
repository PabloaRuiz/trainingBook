package com.trainingbook.resource;

import com.trainingbook.resource.dto.PlanningDtos.ExerciseRequest;
import com.trainingbook.resource.dto.PlanningDtos.ExerciseResponse;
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
import com.trainingbook.service.PlanningService;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.UUID;

import static jakarta.ws.rs.core.MediaType.APPLICATION_JSON;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

@Path("/v1/plannings")
@Produces(APPLICATION_JSON)
@Consumes(APPLICATION_JSON)
public class PlanningResource {

    private final PlanningService service;

    public PlanningResource(PlanningService service) {
        this.service = service;
    }

    @GET
    public List<PlanningResponse> list(@QueryParam("title") String title) {
        return service.list(title);
    }

    @GET
    @Path("/{planningId}")
    public PlanningResponse find(@PathParam("planningId") UUID planningId) {
        return service.find(planningId);
    }

    @POST
    public Response create(PlanningRequest request) {
        return Response.status(Response.Status.CREATED).entity(service.create(request)).build();
    }

    @PUT
    @Path("/{planningId}")
    public PlanningResponse update(@PathParam("planningId") UUID planningId, PlanningRequest request) {
        return service.update(planningId, request);
    }

    @DELETE
    @Path("/{planningId}")
    public Response delete(@PathParam("planningId") UUID planningId) {
        service.delete(planningId);
        return Response.noContent().build();
    }

    @PUT
    @Path("/{planningId}/weeks/{weekId}")
    public WeekResponse updateWeek(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            WeekRequest request
    ) {
        return service.updateWeek(planningId, weekId, request);
    }

    @POST
    @Path("/{planningId}/weeks/{weekId}/sessions")
    public Response createSession(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            SessionRequest request
    ) {
        return Response.status(Response.Status.CREATED)
                .entity(service.createSession(planningId, weekId, request))
                .build();
    }

    @POST
    @Path("/{planningId}/sessions/batch")
    public Response createSessionsWithExercises(
            @PathParam("planningId") UUID planningId,
            ManualSessionBatchRequest request
    ) {
        return Response.status(Response.Status.CREATED)
                .entity(service.createSessionsWithExercises(planningId, request))
                .build();
    }

    @PUT
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}")
    public SessionResponse updateSession(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId,
            SessionRequest request
    ) {
        return service.updateSession(planningId, weekId, sessionId, request);
    }

    @DELETE
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}")
    public Response deleteSession(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId
    ) {
        service.deleteSession(planningId, weekId, sessionId);
        return Response.noContent().build();
    }

    @PUT
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}/completion")
    public SessionResponse updateSessionCompletion(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId,
            SessionCompletionRequest request
    ) {
        return service.updateSessionCompletion(planningId, weekId, sessionId, request);
    }

    @POST
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}/exercises")
    public Response createExercise(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId,
            ExerciseRequest request
    ) {
        return Response.status(Response.Status.CREATED)
                .entity(service.createExercise(planningId, weekId, sessionId, request))
                .build();
    }

    @PUT
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}/exercises/{exerciseId}")
    public ExerciseResponse updateExercise(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId,
            @PathParam("exerciseId") UUID exerciseId,
            ExerciseRequest request
    ) {
        return service.updateExercise(planningId, weekId, sessionId, exerciseId, request);
    }

    @DELETE
    @Path("/{planningId}/weeks/{weekId}/sessions/{sessionId}/exercises/{exerciseId}")
    public Response deleteExercise(
            @PathParam("planningId") UUID planningId,
            @PathParam("weekId") UUID weekId,
            @PathParam("sessionId") UUID sessionId,
            @PathParam("exerciseId") UUID exerciseId
    ) {
        service.deleteExercise(planningId, weekId, sessionId, exerciseId);
        return Response.noContent().build();
    }

    @POST
    @Path("/{planningId}/spreadsheet-import/preview")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public SpreadsheetImportPreviewResponse previewSpreadsheetImport(
            @PathParam("planningId") UUID planningId,
            @RestForm("file") FileUpload file
    ) {
        return service.previewSpreadsheetImport(planningId, file);
    }

    @POST
    @Path("/{planningId}/spreadsheet-import")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public PlanningResponse importSpreadsheet(
            @PathParam("planningId") UUID planningId,
            @RestForm("file") FileUpload file
    ) {
        return service.importSpreadsheet(planningId, file);
    }

    @GET
    @Path("/{planningId}/metrics/load-progression")
    public LoadProgressionResponse getLoadProgression(@PathParam("planningId") UUID planningId) {
        return service.getLoadProgression(planningId);
    }

    @GET
    @Path("/{planningId}/metrics/training")
    public TrainingMetricsResponse getTrainingMetrics(@PathParam("planningId") UUID planningId) {
        return service.getTrainingMetrics(planningId);
    }
}
