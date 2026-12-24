package com.example.kanban.board;

public record BoardResponse(Long id, String name) {

    public static BoardResponse from(Board board) {
        return new BoardResponse(board.getId(), board.getName());
    }
}