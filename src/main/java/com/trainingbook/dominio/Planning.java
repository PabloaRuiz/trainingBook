package com.trainingbook.dominio;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import org.hibernate.annotations.UuidGenerator;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "plannings")
public class Planning {

    @Id
    @UuidGenerator
    private UUID id;

    @Column(length = 50, nullable = false)
    private String title;

    @Column(length = 200)
    private String description;

    @Column(nullable = false)
    private Integer numberOfWeeks;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "planning_id", nullable = false)
    @OrderBy("weekNumber")
    private List<PlanningWeek> weeks = new ArrayList<>();

    public Planning() {
    }

    public Planning(String title, String description, Integer numberOfWeeks) {
        updateDetails(title, description, numberOfWeeks);
        generateWeeks(numberOfWeeks);
    }

    public Planning(User owner, String title, String description, Integer numberOfWeeks) {
        this(title, description, numberOfWeeks);
        this.owner = owner;
    }

    public void updateDetails(String title, String description, Integer numberOfWeeks) {
        if (title == null || title.isBlank() || title.length() > 50) {
            throw new IllegalArgumentException("Planning title is required and must have at most 50 characters.");
        }
        if (description != null && description.length() > 200) {
            throw new IllegalArgumentException("Planning description must have at most 200 characters.");
        }
        if (numberOfWeeks == null || numberOfWeeks < 1 || numberOfWeeks > 52) {
            throw new IllegalArgumentException("Planning number of weeks must be between 1 and 52.");
        }

        this.title = title.trim();
        this.description = description;
        resizeWeeks(numberOfWeeks);
        this.numberOfWeeks = numberOfWeeks;
    }

    private void generateWeeks(int amount) {
        for (int weekNumber = 1; weekNumber <= amount; weekNumber++) {
            weeks.add(new PlanningWeek(weekNumber));
        }
    }

    private void resizeWeeks(int amount) {
        if (weeks.isEmpty()) {
            return;
        }
        while (weeks.size() < amount) {
            weeks.add(new PlanningWeek(weeks.size() + 1));
        }
        while (weeks.size() > amount) {
            weeks.remove(weeks.size() - 1);
        }
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public Integer getNumberOfWeeks() {
        return numberOfWeeks;
    }

    public User getOwner() {
        return owner;
    }

    public void setOwner(User owner) {
        if (owner == null) {
            throw new IllegalArgumentException("Planning owner is required.");
        }
        this.owner = owner;
    }

    public List<PlanningWeek> getWeeks() {
        return weeks;
    }

    public int getTotalSessions() {
        return weeks.stream()
                .mapToInt(week -> week.getSessions().size())
                .sum();
    }

    public int getCompletedSessions() {
        return weeks.stream()
                .flatMap(week -> week.getSessions().stream())
                .mapToInt(session -> session.isCompleted() ? 1 : 0)
                .sum();
    }

    public int getProgressPercentage() {
        int totalSessions = getTotalSessions();
        if (totalSessions == 0) {
            return 0;
        }
        return (int) Math.round((getCompletedSessions() * 100.0) / totalSessions);
    }
}
