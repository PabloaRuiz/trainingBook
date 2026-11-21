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

import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "training_sessions")
public class TrainingSession {

    @Id
    @UuidGenerator
    private UUID id;

    @Column(length = 80, nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DayOfWeek dayOfWeek;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "session_id", nullable = false)
    @OrderBy("name")
    private List<Exercise> exercises = new ArrayList<>();

    @Column(nullable = false)
    private boolean completed = false;

    public TrainingSession() {
    }

    public TrainingSession(String name, DayOfWeek dayOfWeek) {
        update(name, dayOfWeek);
    }

    public void update(String name, DayOfWeek dayOfWeek) {
        if (name == null || name.isBlank() || name.length() > 80) {
            throw new IllegalArgumentException("Session name is required and must have at most 80 characters.");
        }
        if (dayOfWeek == null) {
            throw new IllegalArgumentException("Session day of week is required.");
        }
        this.name = name.trim();
        this.dayOfWeek = dayOfWeek;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public DayOfWeek getDayOfWeek() {
        return dayOfWeek;
    }

    public List<Exercise> getExercises() {
        return exercises;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }
}
