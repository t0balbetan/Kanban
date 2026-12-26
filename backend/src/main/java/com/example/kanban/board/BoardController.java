package com.example.kanban.board;

import com.example.kanban.common.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@Tag(name = "Tableros")
@RestController
@RequestMapping("/boards")
@RequiredArgsConstructor
public class BoardController {

    private final BoardService boardService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BoardResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BoardRequest request) {
        return boardService.create(SecurityUtils.userId(jwt), request);
    }

    @GetMapping
    public List<BoardResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return boardService.findAll(SecurityUtils.userId(jwt));
    }

    @GetMapping("/{id}")
    public BoardResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return boardService.findById(SecurityUtils.userId(jwt), id);
    }

    @PutMapping("/{id}")
    public BoardResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                @Valid @RequestBody BoardUpdateRequest request) {
        return boardService.update(SecurityUtils.userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        boardService.delete(SecurityUtils.userId(jwt), id);
    }
}