package com.trainingbook.dominio;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.CascadeType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import org.hibernate.annotations.UuidGenerator;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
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

    @Column(length = 120)
    private String category;

    @Column(length = 500)
    private String prescription;

    @Column(name = "prescribed_load_kg", precision = 8, scale = 3)
    private BigDecimal prescribedLoadKg;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "exercise_id", nullable = false)
    @OrderBy("setNumber")
    private List<ExecutedSet> executedSets = new ArrayList<>();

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

    public static Exercise imported(
            String name,
            Integer sets,
            Integer repetitions,
            String load,
            String notes,
            String category,
            String prescription,
            BigDecimal prescribedLoadKg,
            List<ExecutedSet> executedSets
    ) {
        Exercise exercise = new Exercise();
        exercise.updateInternal(name, sets, repetitions, load, notes, true);
        exercise.category = category;
        exercise.prescription = prescription;
        exercise.prescribedLoadKg = prescribedLoadKg;
        exercise.executedSets.addAll(executedSets);
        return exercise;
    }

    public void update(String name, Integer sets, Integer repetitions, String load, String notes) {
        updateInternal(name, sets, repetitions, load, notes, false);
    }

    public void updateDetails(String category, String prescription, BigDecimal prescribedLoadKg, List<ExecutedSet> sets) {
        if (category != null && category.length() > 120) throw new IllegalArgumentException("Exercise category must have at most 120 characters.");
        if (prescription != null && prescription.length() > 500) throw new IllegalArgumentException("Exercise prescription must have at most 500 characters.");
        if (prescribedLoadKg != null && prescribedLoadKg.signum() <= 0) throw new IllegalArgumentException("Prescribed load must be greater than zero.");
        if (prescribedLoadKg != null) {
            BigDecimal normalized = prescribedLoadKg.stripTrailingZeros();
            if (normalized.scale() > 3 || normalized.precision() - normalized.scale() > 5) {
                throw new IllegalArgumentException("Prescribed load exceeds supported precision.");
            }
        }
        Set<Integer> numbers = new HashSet<>();
        for (ExecutedSet set : sets) {
            if (!numbers.add(set.getSetNumber())) throw new IllegalArgumentException("Executed set numbers must be unique.");
        }
        this.category = category;
        this.prescription = prescription;
        this.prescribedLoadKg = prescribedLoadKg;
        this.executedSets.clear();
        this.executedSets.addAll(sets);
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

    public String getCategory() { return category; }
    public String getPrescription() { return prescription; }
    public BigDecimal getPrescribedLoadKg() { return prescribedLoadKg; }
    public List<ExecutedSet> getExecutedSets() { return executedSets; }
}
