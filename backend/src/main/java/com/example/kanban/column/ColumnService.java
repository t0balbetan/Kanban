package com.example.kanban.column;

import com.example.kanban.board.Board;
import com.example.kanban.board.BoardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ColumnService {

    private final BoardColumnRepository columnRepository;
    private final BoardRepository boardRepository;

    @Transactional
    public ColumnResponse create(Long userId, Long boardId, ColumnRequest request) {
        Board board = getOwnedBoardOrThrow(userId, boardId);

        BoardColumn column = new BoardColumn();
        column.setName(request.name());
        column.setBoard(board);
        column.setPosition((int) columnRepository.countByBoardId(boardId));

        return ColumnResponse.from(columnRepository.save(column));
    }

    @Transactional(readOnly = true)
    public List<ColumnResponse> findByBoard(Long userId, Long boardId) {
        getOwnedBoardOrThrow(userId, boardId);

        return columnRepository.findByBoardIdOrderByPositionAsc(boardId).stream()
                .map(ColumnResponse::from)
                .toList();
    }

    @Transactional
    public ColumnResponse update(Long userId, Long id, ColumnRequest request) {
        BoardColumn column = getOwnedOrThrow(userId, id);
        column.setName(request.name());
        return ColumnResponse.from(column);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        BoardColumn column = getOwnedOrThrow(userId, id);
        Long boardId = column.getBoard().getId();

        columnRepository.delete(column);

        List<BoardColumn> remaining = columnRepository.findByBoardIdOrderByPositionAsc(boardId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
    }

    private Board getOwnedBoardOrThrow(Long userId, Long boardId) {
        return boardRepository.findByIdAndOwnerId(boardId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tablero no encontrado"));
    }

    private BoardColumn getOwnedOrThrow(Long userId, Long id) {
        return columnRepository.findByIdAndBoardOwnerId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Columna no encontrada"));
    }
}