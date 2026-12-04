package com.example.demo.progress;

import org.springframework.stereotype.Service;

@Service
public class ProgressService {
    private final ProgressRepository progress;

    ProgressService(ProgressRepository progress) {
        this.progress = progress;
    }

    public int findYear(String username) {
        return progress.findYear(username);
    }

    int saveYear(String username, int year) {
        return progress.saveYear(username, year);
    }
}
