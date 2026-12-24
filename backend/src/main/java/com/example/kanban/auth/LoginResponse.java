package com.example.kanban.auth;

import com.example.kanban.user.UserResponse;

public record LoginResponse(String token, UserResponse user) {
}