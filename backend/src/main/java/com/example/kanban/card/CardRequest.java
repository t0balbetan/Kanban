package com.example.kanban.card;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CardRequest(
        @NotBlank String title,
        @Size(max = 2000) String description,
        LocalDate dueDate
) {
}