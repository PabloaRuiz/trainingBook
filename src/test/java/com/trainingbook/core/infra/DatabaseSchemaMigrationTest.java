package com.trainingbook.core.infra;

import com.trainingbook.service.PasswordHashService;
import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.Statement;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class DatabaseSchemaMigrationTest {

    @Test
    void migratesLegacyRowsAndIsSafeToApplyAgain() throws Exception {
        var dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:mem:migration-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1");
        UUID planningId = UUID.randomUUID();
        UUID exerciseId = UUID.randomUUID();
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            statement.execute("create table plannings (id uuid primary key)");
            statement.execute("create table training_sessions (id uuid primary key)");
            statement.execute("create table exercises (id uuid primary key, name varchar(80), sets integer, repetitions integer, training_load varchar(50), notes varchar(1000))");
            statement.execute("insert into plannings(id) values ('" + planningId + "')");
            statement.execute("insert into exercises(id, name, sets, repetitions, training_load, notes) values ('" + exerciseId + "', 'Agachamento', 3, 8, '70 kg', 'Preservar')");
        }
        var migration = new DatabaseSchemaMigration(dataSource, new PasswordHashService());
        migration.legacyPassword = "legacy-migration-test";
        migration.applyMigrations();
        migration.applyMigrations();

        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            try (var result = statement.executeQuery("select user_id from plannings where id = '" + planningId + "'")) {
                result.next();
                assertNotNull(result.getObject(1));
            }
            try (var result = statement.executeQuery("select count(*) from users where email = 'legacy@trainingbook.local'")) {
                result.next();
                assertEquals(1, result.getInt(1));
            }
            try (var result = statement.executeQuery("select notes, training_load from exercises where id = '" + exerciseId + "'")) {
                result.next();
                assertEquals("Preservar", result.getString(1));
                assertEquals("70 kg", result.getString(2));
            }
            try (var result = statement.executeQuery("select count(*) from trainingbook_schema_version")) {
                result.next();
                assertEquals(2, result.getInt(1));
            }
            try (var result = statement.executeQuery("select count(*) from information_schema.columns where table_name = 'EXERCISES' and column_name in ('CATEGORY','PRESCRIPTION','PRESCRIBED_LOAD_KG')")) {
                result.next();
                assertEquals(3, result.getInt(1));
            }
            try (var result = statement.executeQuery("select count(*) from information_schema.columns where table_name = 'TRAINING_SESSIONS' and column_name = 'COMPLETED'")) {
                result.next();
                assertEquals(1, result.getInt(1));
            }
        }
    }
}
