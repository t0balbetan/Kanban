package com.example.kanban.auth;

import com.example.kanban.user.User;
import com.example.kanban.user.UserRepository;
import com.example.kanban.user.UserResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    void registerStoresEncodedPasswordAndNormalizedEmail() {
        when(userRepository.existsByEmail("ana@test.com")).thenReturn(false);
        when(passwordEncoder.encode("clave12345")).thenReturn("HASH");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = authService.register(new RegisterRequest("  Ana  ", "  ANA@Test.com ", "clave12345"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();

        assertThat(saved.getEmail()).isEqualTo("ana@test.com");
        assertThat(saved.getName()).isEqualTo("Ana");
        assertThat(saved.getPassword()).isEqualTo("HASH"); // nunca la contraseña original
        assertThat(response.email()).isEqualTo("ana@test.com");
    }

    @Test
    void registerWithExistingEmailIsRejected() {
        when(userRepository.existsByEmail("ana@test.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("Ana", "ana@test.com", "clave12345")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));

        verify(userRepository, never()).save(any());
    }

    @Test
    void loginWithValidCredentialsReturnsToken() {
        User user = new User();
        user.setId(1L);
        user.setName("Ana");
        user.setEmail("ana@test.com");
        user.setPassword("HASH");

        when(userRepository.findByEmail("ana@test.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("clave12345", "HASH")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("token-123");

        LoginResponse response = authService.login(new LoginRequest("ana@test.com", "clave12345"));

        assertThat(response.token()).isEqualTo("token-123");
        assertThat(response.user().email()).isEqualTo("ana@test.com");
    }

    @Test
    void loginWithWrongPasswordIsUnauthorized() {
        User user = new User();
        user.setEmail("ana@test.com");
        user.setPassword("HASH");

        when(userRepository.findByEmail("ana@test.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("incorrecta1", "HASH")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("ana@test.com", "incorrecta1")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));

        verifyNoInteractions(jwtService);
    }

    @Test
    void loginWithUnknownEmailIsUnauthorized() {
        when(userRepository.findByEmail("nadie@test.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nadie@test.com", "clave12345")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
    }
}