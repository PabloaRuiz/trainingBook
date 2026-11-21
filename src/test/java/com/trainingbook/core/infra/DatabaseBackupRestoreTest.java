package com.trainingbook.core.infra;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DatabaseBackupRestoreTest {

    @Test
    void copiedStoppedH2DatabaseOpensWithItsTrainingRecords(@TempDir Path directory) throws Exception {
        Path sourceBase = directory.resolve("source/trainingbook");
        Path backupBase = directory.resolve("backup/trainingbook");
        Files.createDirectories(sourceBase.getParent());
        Files.createDirectories(backupBase.getParent());
        JdbcDataSource source = dataSource(sourceBase);
        try (Connection connection = source.getConnection(); Statement statement = connection.createStatement()) {
            statement.execute("create table training_records (id integer primary key, exercise varchar(80), load_kg decimal(8,3), repetitions integer)");
            statement.execute("insert into training_records values (1, 'Agachamento', 72.5, 8)");
        }

        Files.copy(Path.of(sourceBase + ".mv.db"), Path.of(backupBase + ".mv.db"));
        JdbcDataSource restored = dataSource(backupBase);
        try (Connection connection = restored.getConnection(); Statement statement = connection.createStatement();
             var result = statement.executeQuery("select exercise, load_kg, repetitions from training_records where id = 1")) {
            result.next();
            assertEquals("Agachamento", result.getString(1));
            assertEquals(72.5, result.getDouble(2));
            assertEquals(8, result.getInt(3));
        }
    }

    private JdbcDataSource dataSource(Path basePath) {
        JdbcDataSource dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:file:" + basePath);
        return dataSource;
    }
}
