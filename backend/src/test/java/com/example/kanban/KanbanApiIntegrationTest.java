package com.example.kanban;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class KanbanApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    // ---------- Seguridad ----------

    @Test
    void requestsWithoutValidTokenAreRejected() throws Exception {
        mockMvc.perform(get("/boards"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/boards").header("Authorization", "Bearer token-invalido"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registeredUserCanLoginAndReadOwnProfile() throws Exception {
        String token = registerAndLogin();

        getAs("/auth/me", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").exists())
                .andExpect(jsonPath("$.password").doesNotExist()); // nunca se devuelve la contraseña
    }

    @Test
    void registeringTheSameEmailTwiceIsRejected() throws Exception {
        String email = UUID.randomUUID() + "@test.com";
        String json = "{\"name\":\"Usuario\",\"email\":\"" + email + "\",\"password\":\"clave12345\"}";

        mockMvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isConflict());
    }

    // ---------- Errores ----------

    @Test
    void errorsUseTheCommonJsonFormat() throws Exception {
        String token = registerAndLogin();

        postAs("/boards", token, "{\"name\":\"\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.name").exists());

        getAs("/boards/999999", token)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Tablero no encontrado"));
    }

    // ---------- Flujo completo ----------

    @Test
    void fullKanbanFlowCreatesMovesAndReordersCards() throws Exception {
        String token = registerAndLogin();

        long boardId = createAs("/boards", token, "{\"name\":\"Proyecto\"}");
        long todo = createAs("/boards/" + boardId + "/columns", token, "{\"name\":\"Por hacer\"}");
        long done = createAs("/boards/" + boardId + "/columns", token, "{\"name\":\"Hecho\"}");

        long cardA = createAs("/columns/" + todo + "/cards", token, "{\"title\":\"A\"}");
        long cardB = createAs("/columns/" + todo + "/cards", token, "{\"title\":\"B\"}");
        long cardC = createAs("/columns/" + todo + "/cards", token, "{\"title\":\"C\"}");

        // C pasa a "Hecho"
        patchAs("/cards/" + cardC + "/move", token, "{\"columnId\":" + done + ",\"position\":0}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.columnId").value(done));

        getAs("/columns/" + todo + "/cards", token)
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("A"))
                .andExpect(jsonPath("$[1].title").value("B"))
                .andExpect(jsonPath("$[1].position").value(1));

        getAs("/columns/" + done + "/cards", token)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("C"));

        // B sube al inicio de "Por hacer"
        patchAs("/cards/" + cardB + "/move", token, "{\"columnId\":" + todo + ",\"position\":0}")
                .andExpect(status().isOk());

        getAs("/columns/" + todo + "/cards", token)
                .andExpect(jsonPath("$[0].title").value("B"))
                .andExpect(jsonPath("$[1].title").value("A"));

        // Al borrar B, A queda en la posición 0
        deleteAs("/cards/" + cardB, token).andExpect(status().isNoContent());

        getAs("/columns/" + todo + "/cards", token)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(cardA))
                .andExpect(jsonPath("$[0].position").value(0));
    }

    // ---------- Aislamiento entre usuarios ----------

    @Test
    void usersCannotSeeOrModifyEachOthersData() throws Exception {
        String tokenA = registerAndLogin();
        String tokenB = registerAndLogin();

        long boardId = createAs("/boards", tokenA, "{\"name\":\"Tablero de A\"}");
        long columnId = createAs("/boards/" + boardId + "/columns", tokenA, "{\"name\":\"Por hacer\"}");
        long cardId = createAs("/columns/" + columnId + "/cards", tokenA, "{\"title\":\"Tarea de A\"}");

        // B no ve nada
        getAs("/boards", tokenB)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // B no puede leer, crear, mover ni borrar lo de A (404, no 403: ni siquiera se revela que existe)
        getAs("/boards/" + boardId, tokenB).andExpect(status().isNotFound());
        getAs("/boards/" + boardId + "/columns", tokenB).andExpect(status().isNotFound());
        getAs("/columns/" + columnId + "/cards", tokenB).andExpect(status().isNotFound());
        postAs("/boards/" + boardId + "/columns", tokenB, "{\"name\":\"Intruso\"}").andExpect(status().isNotFound());
        postAs("/columns/" + columnId + "/cards", tokenB, "{\"title\":\"Intruso\"}").andExpect(status().isNotFound());
        patchAs("/cards/" + cardId + "/move", tokenB, "{\"columnId\":" + columnId + ",\"position\":0}")
                .andExpect(status().isNotFound());
        deleteAs("/cards/" + cardId, tokenB).andExpect(status().isNotFound());
        deleteAs("/boards/" + boardId, tokenB).andExpect(status().isNotFound());

        // Y los datos de A siguen intactos
        getAs("/boards/" + boardId, tokenA).andExpect(status().isOk());
        getAs("/columns/" + columnId + "/cards", tokenA)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Tarea de A"));
    }

    // ---------- Utilidades ----------

    private String registerAndLogin() throws Exception {
        String email = UUID.randomUUID() + "@test.com";

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Usuario\",\"email\":\"" + email + "\",\"password\":\"clave12345\"}"))
                .andExpect(status().isCreated());

        String body = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"clave12345\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        return JsonPath.read(body, "$.token");
    }

    private long createAs(String url, String token, String json) throws Exception {
        String body = postAs(url, token, json)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        Number id = JsonPath.read(body, "$.id");
        return id.longValue();
    }

    private ResultActions getAs(String url, String token) throws Exception {
        return mockMvc.perform(get(url).header("Authorization", "Bearer " + token));
    }

    private ResultActions postAs(String url, String token, String json) throws Exception {
        return mockMvc.perform(post(url)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions patchAs(String url, String token, String json) throws Exception {
        return mockMvc.perform(patch(url)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions deleteAs(String url, String token) throws Exception {
        return mockMvc.perform(delete(url).header("Authorization", "Bearer " + token));
    }
}