package com.example.kanban.card;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CardRepository extends JpaRepository<Card, Long> {
    List<Card> findByBoardColumnIdOrderByPositionAsc(Long columnId);

    long countByBoardColumnId(Long columnId);

    Optional<Card> findByIdAndBoardColumnBoardOwnerId(Long id, Long ownerId);
}