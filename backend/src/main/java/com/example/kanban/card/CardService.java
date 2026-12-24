package com.example.kanban.card;

import com.example.kanban.column.BoardColumn;
import com.example.kanban.column.BoardColumnRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CardService {

    private final CardRepository cardRepository;
    private final BoardColumnRepository columnRepository;

    @Transactional
    public CardResponse create(Long userId, Long columnId, CardRequest request) {
        BoardColumn column = getOwnedColumnOrThrow(userId, columnId);

        Card card = new Card();
        card.setTitle(request.title());
        card.setDescription(request.description());
        card.setDueDate(request.dueDate());
        card.setBoardColumn(column);
        card.setPosition((int) cardRepository.countByBoardColumnId(columnId));

        return CardResponse.from(cardRepository.save(card));
    }

    @Transactional(readOnly = true)
    public List<CardResponse> findByColumn(Long userId, Long columnId) {
        getOwnedColumnOrThrow(userId, columnId);

        return cardRepository.findByBoardColumnIdOrderByPositionAsc(columnId).stream()
                .map(CardResponse::from)
                .toList();
    }

    @Transactional
    public CardResponse update(Long userId, Long id, CardRequest request) {
        Card card = getOwnedOrThrow(userId, id);
        card.setTitle(request.title());
        card.setDescription(request.description());
        card.setDueDate(request.dueDate());
        return CardResponse.from(card);
    }

    @Transactional
    public CardResponse move(Long userId, Long id, MoveCardRequest request) {
        Card card = getOwnedOrThrow(userId, id);
        BoardColumn source = card.getBoardColumn();
        BoardColumn target = getOwnedColumnOrThrow(userId, request.columnId());

        if (!source.getBoard().getId().equals(target.getBoard().getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se puede mover una card a otro tablero");
        }

        List<Card> sourceCards = new ArrayList<>(
                cardRepository.findByBoardColumnIdOrderByPositionAsc(source.getId()));
        sourceCards.removeIf(c -> c.getId().equals(card.getId()));

        boolean sameColumn = source.getId().equals(target.getId());
        List<Card> targetCards = sameColumn
                ? sourceCards
                : new ArrayList<>(cardRepository.findByBoardColumnIdOrderByPositionAsc(target.getId()));

        int index = Math.min(request.position(), targetCards.size());
        targetCards.add(index, card);
        card.setBoardColumn(target);

        renumber(sourceCards);
        if (!sameColumn) {
            renumber(targetCards);
        }

        return CardResponse.from(card);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Card card = getOwnedOrThrow(userId, id);
        Long columnId = card.getBoardColumn().getId();

        cardRepository.delete(card);

        renumber(new ArrayList<>(cardRepository.findByBoardColumnIdOrderByPositionAsc(columnId)));
    }

    private void renumber(List<Card> cards) {
        for (int i = 0; i < cards.size(); i++) {
            cards.get(i).setPosition(i);
        }
    }

    private Card getOwnedOrThrow(Long userId, Long id) {
        return cardRepository.findByIdAndBoardColumnBoardOwnerId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Card no encontrada"));
    }

    private BoardColumn getOwnedColumnOrThrow(Long userId, Long columnId) {
        return columnRepository.findByIdAndBoardOwnerId(columnId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Columna no encontrada"));
    }
}