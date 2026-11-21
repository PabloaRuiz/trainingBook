package com.trainingbook.dominio;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.UuidGenerator;

import java.util.UUID;

@Entity
@Table(name = "exercises")
public class Exercise {

    @Id
    @UuidGenerator
    private UUID id;

    @Column(length = 80, nullable = false)
    private String name;

    @Column
    private Integer sets;

    @Column
    private Integer repetitions;

    @Column(name = "training_load", length = 50)
    private String load;

    @Column(length = 1000)
    private String notes;

    public Exercise() {
    }

    public Exercise(String name, Integer sets, Integer repetitions, String load, String notes) {
        update(name, sets, repetitions, load, notes);
    }

    public static Exercise imported(String name, String load, String notes) {
        Exercise exercise = new Exercise();
        exercise.updateInternal(name, null, null, load, notes, true);
        return exercise;
    }

    public void update(String name, Integer sets, Integer repetitions, String load, String notes) {
        updateInternal(name, sets, repetitions, load, notes, false);
    }

    private void updateInternal(
            String name,
            Integer sets,
            Integer repetitions,
            String load,
            String notes,
            boolean allowNullVolume
    ) {
        if (name == null || name.isBlank() || name.length() > 80) {
            throw new IllegalArgumentException("Exercise name is required and must have at most 80 characters.");
        }
        if (!allowNullVolume && (sets == null || sets < 1 || repetitions == null || repetitions < 1)) {
            throw new IllegalArgumentException("Exercise sets and repetitions must be greater than zero.");
        }
        if (allowNullVolume && ((sets != null && sets < 1) || (repetitions != null && repetitions < 1))) {
            throw new IllegalArgumentException("Exercise sets and repetitions must be greater than zero.");
        }
        if (load != null && load.length() > 50) {
            throw new IllegalArgumentException("Exercise load must have at most 50 characters.");
        }
        if (notes != null && notes.length() > 1000) {
            throw new IllegalArgumentException("Exercise notes must have at most 1000 characters.");
        }
        this.name = name.trim();
        this.sets = sets;
        this.repetitions = repetitions;
        this.load = load;
        this.notes = notes;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public Integer getSets() {
        return sets;
    }

    public Integer getRepetitions() {
        return repetitions;
    }

    public String getLoad() {
        return load;
    }

    public String getNotes() {
        return notes;
    }
}
