package com.example.demo.epochs;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class EpochRepository {
    private final JdbcClient jdbc;

    EpochRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    List<Epoch> findAll() {
        return jdbc.sql("SELECT year, title, description, fictional FROM epochs ORDER BY year")
                .query(Epoch.class)
                .list();
    }

    Optional<Epoch> findByYear(int year) {
        return jdbc.sql("SELECT year, title, description, fictional FROM epochs WHERE year = :year")
                .param("year", year)
                .query(Epoch.class)
                .optional();
    }
}
