package com.trainingbook.service;

import com.trainingbook.dominio.User;
import jakarta.enterprise.context.RequestScoped;

import java.util.Locale;
import java.util.Optional;

@RequestScoped
public class CurrentUserContext {

    private String email;
    private User user;

    public Optional<String> getEmail() {
        return Optional.ofNullable(email);
    }

    public Optional<User> getUser() {
        return Optional.ofNullable(user);
    }

    public void setEmail(String email) {
        this.email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        this.user = null;
    }

    public void setUser(User user) {
        this.user = user;
        this.email = user == null ? null : user.getEmail();
    }

    public void clear() {
        email = null;
        user = null;
    }
}
