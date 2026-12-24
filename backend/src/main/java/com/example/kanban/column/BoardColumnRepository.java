package com.example.kanban.column;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BoardColumnRepository extends JpaRepository<BoardColumn, Long> {
    List<BoardColumn> findByBoardIdOrderByPositionAsc(Long boardId);

    long countByBoardId(Long boardId);

    Optional<BoardColumn> findByIdAndBoardOwnerId(Long id, Long ownerId);
}