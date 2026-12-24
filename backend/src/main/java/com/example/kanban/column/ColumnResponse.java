package com.example.kanban.column;

public record ColumnResponse(Long id, String name, int position) {

    public static ColumnResponse from(BoardColumn column) {
        return new ColumnResponse(column.getId(), column.getName(), column.getPosition());
    }
}