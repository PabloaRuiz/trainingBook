package com.trainingbook.core.infra;

import com.trainingbook.service.PasswordHashService;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

@ApplicationScoped
public class DatabaseSchemaMigration {

    private final DataSource dataSource;
    private final PasswordHashService passwordHashService;

    @ConfigProperty(name = "trainingbook.auth.legacy-password", defaultValue = "__not_configured__")
    String legacyPassword;

    public DatabaseSchemaMigration(DataSource dataSource, PasswordHashService passwordHashService) {
        this.dataSource = dataSource;
        this.passwordHashService = passwordHashService;
    }

    void onStart(@Observes StartupEvent event) {
        applyMigrations();
    }

    void applyMigrations() {
        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement()) {
            statement.executeUpdate("""
                    create table if not exists trainingbook_schema_version (
                        version integer primary key,
                        applied_at timestamp not null
                    )
                    """);
            if (!isVersionApplied(statement, 1)) {
                statement.executeUpdate("""
                        create table if not exists users (
                            id uuid primary key,
                            name varchar(100) not null,
                            email varchar(120) not null unique,
                            password_hash varchar(255) not null,
                            created_at timestamp not null,
                            updated_at timestamp not null
                        )
                        """);
                statement.executeUpdate("""
                        alter table if exists training_sessions
                        add column if not exists completed boolean not null default false
                        """);
                statement.executeUpdate("""
                        alter table if exists plannings
                        add column if not exists user_id uuid
                        """);
                migrateLegacyPlanningOwners(statement);
                markVersion(statement, 1);
            }
            if (!isVersionApplied(statement, 2)) {
                statement.executeUpdate("alter table if exists exercises add column if not exists category varchar(120)");
                statement.executeUpdate("alter table if exists exercises add column if not exists prescription varchar(500)");
                statement.executeUpdate("alter table if exists exercises add column if not exists prescribed_load_kg decimal(8,3)");
                statement.executeUpdate("""
                        create table if not exists exercise_sets (
                            id uuid primary key,
                            exercise_id uuid not null,
                            set_number integer not null,
                            load_kg decimal(8,3),
                            repetitions integer,
                            rpe decimal(3,1),
                            notes varchar(1000),
                            constraint fk_exercise_sets_exercise foreign key (exercise_id) references exercises(id) on delete cascade,
                            constraint uq_exercise_set_number unique (exercise_id, set_number)
                        )
                        """);
                markVersion(statement, 2);
            }
        } catch (SQLException exception) {
            throw new IllegalStateException("Failed to migrate database schema.", exception);
        }
    }

    private boolean isVersionApplied(Statement statement, int version) throws SQLException {
        try (var result = statement.executeQuery("select count(*) from trainingbook_schema_version where version = " + version)) {
            result.next();
            return result.getLong(1) > 0;
        }
    }

    private void markVersion(Statement statement, int version) throws SQLException {
        statement.executeUpdate("insert into trainingbook_schema_version(version, applied_at) values (" + version + ", current_timestamp())");
    }

    private void migrateLegacyPlanningOwners(Statement statement) throws SQLException {
        long unownedPlanningCount;
        try (var result = statement.executeQuery("select count(*) from plannings where user_id is null")) {
            result.next();
            unownedPlanningCount = result.getLong(1);
        }
        if (unownedPlanningCount > 0 && !legacyUserExists(statement)) {
            if (legacyPassword == null || legacyPassword.isBlank() || "__not_configured__".equals(legacyPassword)) {
                throw new IllegalStateException("Legacy plannings need an owner. Set TRAININGBOOK_LEGACY_PASSWORD to migrate them securely.");
            }
            statement.executeUpdate("""
                    insert into users (id, name, email, password_hash, created_at, updated_at)
                    values (random_uuid(), 'Legacy user', 'legacy@trainingbook.local', '%s', current_timestamp(), current_timestamp())
                    """.formatted(passwordHashService.hash(legacyPassword)));
        }
        statement.executeUpdate("""
                update plannings
                set user_id = (select id from users where email = 'legacy@trainingbook.local')
                where user_id is null
                """);
    }

    private boolean legacyUserExists(Statement statement) throws SQLException {
        try (var result = statement.executeQuery(
                "select count(*) from users where email = 'legacy@trainingbook.local'")) {
            result.next();
            return result.getLong(1) > 0;
        }
    }
}
