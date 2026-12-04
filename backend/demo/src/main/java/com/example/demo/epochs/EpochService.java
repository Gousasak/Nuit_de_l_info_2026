package com.example.demo.epochs;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
class EpochService {
    private final EpochRepository epochs;

    EpochService(EpochRepository epochs) {
        this.epochs = epochs;
    }

    List<Epoch> findAll() {
        return epochs.findAll();
    }

    Optional<Epoch> findByYear(int year) {
        return epochs.findByYear(year);
    }
}
