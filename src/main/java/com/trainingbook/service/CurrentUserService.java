package com.trainingbook.service;

import com.trainingbook.dominio.User;
import com.trainingbook.repository.UserRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.NotAuthorizedException;

@ApplicationScoped
public class CurrentUserService {

    private final CurrentUserContext currentUserContext;
    private final UserRepository userRepository;

    public CurrentUserService(CurrentUserContext currentUserContext, UserRepository userRepository) {
        this.currentUserContext = currentUserContext;
        this.userRepository = userRepository;
    }

    public User requireUser() {
        User cachedUser = currentUserContext.getUser().orElse(null);
        if (cachedUser != null) {
            return cachedUser;
        }

        String email = currentUserContext.getEmail()
                .orElseThrow(() -> new NotAuthorizedException("Authentication is required."));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NotAuthorizedException("Authenticated user was not found."));
        currentUserContext.setUser(user);
        return user;
    }

    public void clear() {
        currentUserContext.clear();
    }
}
