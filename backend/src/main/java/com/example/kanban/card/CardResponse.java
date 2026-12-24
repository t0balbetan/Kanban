package com.example.kanban.card;

import java.time.LocalDate;

public record CardResponse(
        Long id,
        String title,
        String description,
        int position,
        LocalDate dueDate,
        Long columnId
) {

    public static CardResponse from(Card card) {
        return new CardResponse(
                card.getId(),
                card.getTitle(),
                card.getDescription(),
                card.getPosition(),
                card.getDueDate(),
                card.getBoardColumn().getId()
        );
    }
}