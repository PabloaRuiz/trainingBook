package com.trainingbook.core.exceptions;

public enum MessageError {
    TRAINING_TITLE_MAX_LENGTH("Training title must have at most 50 characters."),
    TRAINING_EXERCISE_MAX_LENGTH("Training exercise must have at most 50 characters."),
    TRAINING_LOAD_MAX_LENGTH("Training load must have at most 50 characters."),
    PLANNING_TITLE_MAX_LENGTH("Planning title must have at most 50 characters."),
    PLANNING_DESCRIPTION_MAX_LENGTH("Planning description must have at most 200 characters."),
    PLANNING_NUMBER_OF_WEEKS_MIN_VALUE("Planning number of weeks must be greater than 0."),
    PLANNING_NUMBER_OF_WEEKS_MAX_VALUE("Planning number of weeks must be less than or equal to 52.");

    private final String description;

    MessageError(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
