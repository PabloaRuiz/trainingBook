package com.trainingbook.dominio;

import org.hibernate.SessionFactory;
import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class ExecutedSetPersistenceTest {

    @Test
    void preservesExercisePrescriptionAndExecutedSetsAfterDatabaseRestart(@TempDir Path directory) {
        String databaseUrl = "jdbc:h2:file:" + directory.resolve("trainingbook");
        UUID exerciseId;
        try (SessionFactory sessionFactory = openSessionFactory(databaseUrl, "create")) {
            Exercise exercise = Exercise.imported("Agachamento", 3, null, "69.167 kg", "Prescrição técnica",
                    "Pernas", "3 x 8–10", new BigDecimal("70"), List.of(
                            new ExecutedSet(1, new BigDecimal("72.5"), 10, new BigDecimal("8.5"), null),
                            new ExecutedSet(2, new BigDecimal("70"), 9, new BigDecimal("9"), "Pausa longa")
                    ));
            try (var session = sessionFactory.openSession()) {
                var transaction = session.beginTransaction();
                session.persist(exercise);
                transaction.commit();
                exerciseId = exercise.getId();
            }
        }

        try (SessionFactory sessionFactory = openSessionFactory(databaseUrl, "validate");
             var session = sessionFactory.openSession()) {
            var transaction = session.beginTransaction();
            Exercise restored = session.createQuery("from Exercise where id = :id", Exercise.class)
                    .setParameter("id", exerciseId)
                    .getSingleResult();
            assertEquals("Pernas", restored.getCategory());
            assertEquals("3 x 8–10", restored.getPrescription());
            assertEquals(0, new BigDecimal("70").compareTo(restored.getPrescribedLoadKg()));
            assertEquals("Prescrição técnica", restored.getNotes());
            assertEquals(2, restored.getExecutedSets().size());
            assertEquals(0, new BigDecimal("72.5").compareTo(restored.getExecutedSets().getFirst().getLoadKg()));
            assertEquals(10, restored.getExecutedSets().getFirst().getRepetitions());
            assertEquals(0, new BigDecimal("8.5").compareTo(restored.getExecutedSets().getFirst().getRpe()));
            assertEquals("Pausa longa", restored.getExecutedSets().getLast().getNotes());
            assertNotNull(restored.getId());
            transaction.commit();
        }
    }

    private SessionFactory openSessionFactory(String databaseUrl, String schemaAction) {
        StandardServiceRegistry registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.connection.driver_class", "org.h2.Driver")
                .applySetting("hibernate.connection.url", databaseUrl)
                .applySetting("hibernate.dialect", "org.hibernate.dialect.H2Dialect")
                .applySetting("hibernate.hbm2ddl.auto", schemaAction)
                .applySetting("hibernate.bytecode.provider", "none")
                .applySetting("hibernate.show_sql", "false")
                .applySetting("hibernate.archive.autodetection", "none")
                .build();
        try {
            return new MetadataSources(registry)
                    .addAnnotatedClass(Exercise.class)
                    .addAnnotatedClass(ExecutedSet.class)
                    .buildMetadata()
                    .buildSessionFactory();
        } catch (RuntimeException exception) {
            StandardServiceRegistryBuilder.destroy(registry);
            throw exception;
        }
    }
}
