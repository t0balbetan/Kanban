package com.example.kanban.board;

import jakarta.validation.constraints.NotBlank;

public record BoardUpdateRequest(@NotBlank String name) {
}