package com.trainingbook.dominio;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.UuidGenerator;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "exercise_sets")
public class ExecutedSet {
    @Id
    @UuidGenerator
    private UUID id;

    @Column(name = "set_number", nullable = false)
    private Integer setNumber;

    @Column(name = "load_kg", precision = 8, scale = 3)
    private BigDecimal loadKg;

    @Column
    private Integer repetitions;

    @Column(precision = 3, scale = 1)
    private BigDecimal rpe;

    @Column(length = 1000)
    private String notes;

    public ExecutedSet() {
    }

    public ExecutedSet(Integer setNumber, BigDecimal loadKg, Integer repetitions, BigDecimal rpe, String notes) {
        if (setNumber == null || setNumber < 1) throw new IllegalArgumentException("Set number must be greater than zero.");
        if ((loadKg == null) != (repetitions == null)) throw new IllegalArgumentException("Executed load and repetitions must be provided together.");
        if (loadKg != null && loadKg.signum() <= 0) throw new IllegalArgumentException("Executed load must be greater than zero.");
        if (loadKg != null) validatePrecision(loadKg, 3, 5, "Executed load");
        if (repetitions != null && repetitions < 1) throw new IllegalArgumentException("Executed repetitions must be greater than zero.");
        if (rpe != null && (rpe.compareTo(BigDecimal.ONE) < 0 || rpe.compareTo(BigDecimal.TEN) > 0)) throw new IllegalArgumentException("RPE must be between 1 and 10.");
        if (rpe != null) validatePrecision(rpe, 1, 2, "RPE");
        if (notes != null && notes.length() > 1000) throw new IllegalArgumentException("Set notes must have at most 1000 characters.");
        this.setNumber = setNumber;
        this.loadKg = loadKg;
        this.repetitions = repetitions;
        this.rpe = rpe;
        this.notes = notes;
    }

    public UUID getId() { return id; }
    public Integer getSetNumber() { return setNumber; }
    public BigDecimal getLoadKg() { return loadKg; }
    public Integer getRepetitions() { return repetitions; }
    public BigDecimal getRpe() { return rpe; }
    public String getNotes() { return notes; }

    private void validatePrecision(BigDecimal value, int scale, int integerDigits, String label) {
        BigDecimal normalized = value.stripTrailingZeros();
        if (normalized.scale() > scale || normalized.precision() - normalized.scale() > integerDigits) {
            throw new IllegalArgumentException(label + " exceeds supported precision.");
        }
    }
}
