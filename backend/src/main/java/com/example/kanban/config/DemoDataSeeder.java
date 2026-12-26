package com.example.kanban.config;

import com.example.kanban.board.Board;
import com.example.kanban.board.BoardRepository;
import com.example.kanban.card.Card;
import com.example.kanban.column.BoardColumn;
import com.example.kanban.user.User;
import com.example.kanban.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Slf4j
@Component
@RequiredArgsConstructor
public class DemoDataSeeder implements ApplicationRunner {

    private static final String DEMO_EMAIL = "demo@kanban.dev";
    private static final String DEMO_PASSWORD = "demo12345";

    private final UserRepository userRepository;
    private final BoardRepository boardRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.demo-data.enabled:false}")
    private boolean enabled;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || userRepository.existsByEmail(DEMO_EMAIL)) {
            return;
        }

        User user = new User();
        user.setName("Usuario Demo");
        user.setEmail(DEMO_EMAIL);
        user.setPassword(passwordEncoder.encode(DEMO_PASSWORD));
        userRepository.save(user);

        Board board = new Board();
        board.setName("Proyecto de ejemplo");
        board.setOwner(user);

        BoardColumn todo = column(board, "Por hacer", 0);
        BoardColumn doing = column(board, "En progreso", 1);
        BoardColumn done = column(board, "Hecho", 2);

        card(todo, 0, "Diseñar la pantalla de inicio", "Bocetos y paleta de colores", LocalDate.now().plusDays(7));
        card(todo, 1, "Escribir la documentación", "README con capturas e instrucciones", LocalDate.now().plusDays(10));
        card(todo, 2, "Preparar la demo", null, null);
        card(doing, 0, "Implementar el arrastrar y soltar", "Mover tarjetas entre columnas", LocalDate.now().plusDays(2));
        card(doing, 1, "Agregar tests", "Unitarios y de integración", null);
        card(done, 0, "Crear la API REST", "Spring Boot con JWT", null);
        card(done, 1, "Configurar Docker", "Backend, frontend y base de datos", null);

        boardRepository.save(board); // las columnas y tarjetas se guardan en cascada

        log.info("Datos de demostración creados: {}", DEMO_EMAIL);
    }

    private BoardColumn column(Board board, String name, int position) {
        BoardColumn column = new BoardColumn();
        column.setName(name);
        column.setPosition(position);
        column.setBoard(board);
        board.getColumns().add(column);
        return column;
    }

    private void card(BoardColumn column, int position, String title, String description, LocalDate dueDate) {
        Card card = new Card();
        card.setTitle(title);
        card.setDescription(description);
        card.setDueDate(dueDate);
        card.setPosition(position);
        card.setBoardColumn(column);
        column.getCards().add(card);
    }
}