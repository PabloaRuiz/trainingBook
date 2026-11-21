package com.trainingbook.dominio;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import org.hibernate.annotations.UuidGenerator;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "planning_weeks")
public class PlanningWeek {

    @Id
    @UuidGenerator
    private UUID id;

    @Column(nullable = false)
    private Integer weekNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PlanningPhase phase = PlanningPhase.ADAPTATION;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "week_id", nullable = false)
    @OrderBy("name")
    private List<TrainingSession> sessions = new ArrayList<>();

    public PlanningWeek() {
    }

    public PlanningWeek(Integer weekNumber) {
        this.weekNumber = weekNumber;
    }

    public UUID getId() {
        return id;
    }

    public Integer getWeekNumber() {
        return weekNumber;
    }

    public PlanningPhase getPhase() {
        return phase;
    }

    public void setPhase(PlanningPhase phase) {
        if (phase == null) {
            throw new IllegalArgumentException("Planning phase is required.");
        }
        this.phase = phase;
    }

    public List<TrainingSession> getSessions() {
        return sessions;
    }

    public void replaceSessions(List<TrainingSession> sessions) {
        this.sessions.clear();
        this.sessions.addAll(sessions);
    }
}
