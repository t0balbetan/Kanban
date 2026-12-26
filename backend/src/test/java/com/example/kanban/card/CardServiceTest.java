package com.example.kanban.card;

import com.example.kanban.board.Board;
import com.example.kanban.column.BoardColumn;
import com.example.kanban.column.BoardColumnRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CardServiceTest {

    private static final Long USER_ID = 1L;

    @Mock
    private CardRepository cardRepository;

    @Mock
    private BoardColumnRepository columnRepository;

    @InjectMocks
    private CardService cardService;

    private final Board board = board(10L);
    private final BoardColumn todo = column(1L, board);
    private final BoardColumn done = column(2L, board);

    @Test
    void moveWithinSameColumnReordersCards() {
        Card a = card(1L, "A", 0, todo);
        Card b = card(2L, "B", 1, todo);
        Card c = card(3L, "C", 2, todo);

        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(3L, USER_ID)).thenReturn(Optional.of(c));
        when(columnRepository.findByIdAndBoardOwnerId(1L, USER_ID)).thenReturn(Optional.of(todo));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(1L)).thenReturn(List.of(a, b, c));

        cardService.move(USER_ID, 3L, new MoveCardRequest(1L, 0));

        assertThat(c.getPosition()).isZero();
        assertThat(a.getPosition()).isEqualTo(1);
        assertThat(b.getPosition()).isEqualTo(2);
    }

    @Test
    void moveToAnotherColumnRenumbersBothColumns() {
        Card a = card(1L, "A", 0, todo);
        Card b = card(2L, "B", 1, todo);
        Card x = card(3L, "X", 0, done);

        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(1L, USER_ID)).thenReturn(Optional.of(a));
        when(columnRepository.findByIdAndBoardOwnerId(2L, USER_ID)).thenReturn(Optional.of(done));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(1L)).thenReturn(List.of(a, b));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(2L)).thenReturn(List.of(x));

        CardResponse response = cardService.move(USER_ID, 1L, new MoveCardRequest(2L, 1));

        assertThat(response.columnId()).isEqualTo(2L);
        assertThat(a.getBoardColumn()).isSameAs(done);
        assertThat(a.getPosition()).isEqualTo(1); // quedó después de X
        assertThat(x.getPosition()).isZero();
        assertThat(b.getPosition()).isZero();     // la columna de origen se compactó
    }

    @Test
    void movePositionBeyondTheEndPutsCardLast() {
        Card a = card(1L, "A", 0, todo);
        Card x = card(3L, "X", 0, done);

        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(1L, USER_ID)).thenReturn(Optional.of(a));
        when(columnRepository.findByIdAndBoardOwnerId(2L, USER_ID)).thenReturn(Optional.of(done));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(1L)).thenReturn(List.of(a));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(2L)).thenReturn(List.of(x));

        cardService.move(USER_ID, 1L, new MoveCardRequest(2L, 99));

        assertThat(a.getPosition()).isEqualTo(1);
    }

    @Test
    void moveToColumnOfAnotherBoardIsRejected() {
        Card a = card(1L, "A", 0, todo);
        BoardColumn foreign = column(5L, board(11L));

        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(1L, USER_ID)).thenReturn(Optional.of(a));
        when(columnRepository.findByIdAndBoardOwnerId(5L, USER_ID)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> cardService.move(USER_ID, 1L, new MoveCardRequest(5L, 0)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void moveCardOfAnotherUserIsNotFound() {
        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(99L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> cardService.move(USER_ID, 99L, new MoveCardRequest(1L, 0)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void deleteCompactsRemainingPositions() {
        Card a = card(1L, "A", 0, todo);
        Card b = card(2L, "B", 1, todo);
        Card c = card(3L, "C", 2, todo);

        when(cardRepository.findByIdAndBoardColumnBoardOwnerId(2L, USER_ID)).thenReturn(Optional.of(b));
        when(cardRepository.findByBoardColumnIdOrderByPositionAsc(1L)).thenReturn(List.of(a, c));

        cardService.delete(USER_ID, 2L);

        verify(cardRepository).delete(b);
        assertThat(a.getPosition()).isZero();
        assertThat(c.getPosition()).isEqualTo(1);
    }

    @Test
    void createAppendsCardAtTheEndOfTheColumn() {
        when(columnRepository.findByIdAndBoardOwnerId(1L, USER_ID)).thenReturn(Optional.of(todo));
        when(cardRepository.countByBoardColumnId(1L)).thenReturn(3L);
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CardResponse response = cardService.create(USER_ID, 1L, new CardRequest("Nueva", null, null));

        assertThat(response.title()).isEqualTo("Nueva");
        assertThat(response.position()).isEqualTo(3);
        assertThat(response.columnId()).isEqualTo(1L);
    }

    @Test
    void createInColumnOfAnotherUserIsNotFound() {
        when(columnRepository.findByIdAndBoardOwnerId(1L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> cardService.create(USER_ID, 1L, new CardRequest("Nueva", null, null)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));

        verifyNoInteractions(cardRepository);
    }

    // ---------- Datos de prueba ----------

    private static Board board(Long id) {
        Board board = new Board();
        board.setId(id);
        return board;
    }

    private static BoardColumn column(Long id, Board board) {
        BoardColumn column = new BoardColumn();
        column.setId(id);
        column.setBoard(board);
        return column;
    }

    private static Card card(Long id, String title, int position, BoardColumn column) {
        Card card = new Card();
        card.setId(id);
        card.setTitle(title);
        card.setPosition(position);
        card.setBoardColumn(column);
        return card;
    }
}