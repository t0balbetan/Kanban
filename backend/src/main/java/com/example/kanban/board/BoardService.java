package com.example.kanban.board;

import com.example.kanban.user.User;
import com.example.kanban.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BoardService {

    private final BoardRepository boardRepository;
    private final UserRepository userRepository;

    @Transactional
    public BoardResponse create(Long userId, BoardRequest request) {
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario no válido"));

        Board board = new Board();
        board.setName(request.name());
        board.setOwner(owner);

        return BoardResponse.from(boardRepository.save(board));
    }

    @Transactional(readOnly = true)
    public List<BoardResponse> findAll(Long userId) {
        return boardRepository.findByOwnerId(userId).stream()
                .map(BoardResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public BoardResponse findById(Long userId, Long id) {
        return BoardResponse.from(getOwnedOrThrow(userId, id));
    }

    @Transactional
    public BoardResponse update(Long userId, Long id, BoardUpdateRequest request) {
        Board board = getOwnedOrThrow(userId, id);
        board.setName(request.name());
        return BoardResponse.from(board);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        boardRepository.delete(getOwnedOrThrow(userId, id));
    }

    private Board getOwnedOrThrow(Long userId, Long id) {
        return boardRepository.findByIdAndOwnerId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tablero no encontrado"));
    }
}