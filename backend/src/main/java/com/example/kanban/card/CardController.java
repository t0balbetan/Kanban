package com.example.kanban.card;

import com.example.kanban.common.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CardController {

    private final CardService cardService;

    @PostMapping("/columns/{columnId}/cards")
    @ResponseStatus(HttpStatus.CREATED)
    public CardResponse create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long columnId,
                               @Valid @RequestBody CardRequest request) {
        return cardService.create(SecurityUtils.userId(jwt), columnId, request);
    }

    @GetMapping("/columns/{columnId}/cards")
    public List<CardResponse> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long columnId) {
        return cardService.findByColumn(SecurityUtils.userId(jwt), columnId);
    }

    @PutMapping("/cards/{id}")
    public CardResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                               @Valid @RequestBody CardRequest request) {
        return cardService.update(SecurityUtils.userId(jwt), id, request);
    }

    @PatchMapping("/cards/{id}/move")
    public CardResponse move(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                             @Valid @RequestBody MoveCardRequest request) {
        return cardService.move(SecurityUtils.userId(jwt), id, request);
    }

    @DeleteMapping("/cards/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        cardService.delete(SecurityUtils.userId(jwt), id);
    }
}