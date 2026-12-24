package com.example.kanban.column;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class ColumnController {

    private final ColumnService columnService;

    @PostMapping("/boards/{boardId}/columns")
    @ResponseStatus(HttpStatus.CREATED)
    public ColumnResponse create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long boardId,
                                 @Valid @RequestBody ColumnRequest request) {
        return columnService.create(SecurityUtils.userId(jwt), boardId, request);
    }

    @GetMapping("/boards/{boardId}/columns")
    public List<ColumnResponse> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long boardId) {
        return columnService.findByBoard(SecurityUtils.userId(jwt), boardId);
    }

    @PutMapping("/columns/{id}")
    public ColumnResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                 @Valid @RequestBody ColumnRequest request) {
        return columnService.update(SecurityUtils.userId(jwt), id, request);
    }

    @DeleteMapping("/columns/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        columnService.delete(SecurityUtils.userId(jwt), id);
    }
}