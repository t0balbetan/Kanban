package com.example.kanban.board;

import jakarta.validation.constraints.NotBlank;

public record BoardRequest(@NotBlank String name) {
}