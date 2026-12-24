package com.example.kanban.column;

import jakarta.validation.constraints.NotBlank;

public record ColumnRequest(@NotBlank String name) {
}