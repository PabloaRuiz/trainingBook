package com.trainingbook.repository;

import com.trainingbook.dominio.Planning;
import com.trainingbook.dominio.User;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@ApplicationScoped
public class PlanningRepository implements PanacheRepositoryBase<Planning, UUID> {

    public List<Planning> listByTitleAndOwner(String title, User owner) {
        if (title == null || title.isBlank()) {
            return list("owner = ?1 order by title", owner);
        }
        return list(
                "owner = ?2 and lower(title) like ?1 order by title",
                "%" + title.toLowerCase(Locale.ROOT) + "%",
                owner
        );
    }

    public Optional<Planning> findByIdAndOwner(UUID planningId, User owner) {
        return find("id = ?1 and owner = ?2", planningId, owner).firstResultOptional();
    }

    public boolean deleteByIdAndOwner(UUID planningId, User owner) {
        return findByIdAndOwner(planningId, owner)
                .map(entity -> {
                    delete(entity);
                    return true;
                })
                .orElse(false);
    }
}
