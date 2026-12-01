package cl.relatosypaginas.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.MediaType;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:auth_test",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "app.jwt.secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "app.demo.password=Duoc.2026"
})
@AutoConfigureMockMvc
class MsAuthApplicationTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    private final String url = "/api/v1/auth";

    private JsonNode login(String email) throws Exception {
        String respuesta = mvc.perform(post(url + "/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(Map.of(
                "email", email,
                "password", "Duoc.2026"
            ))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();

        return mapper.readTree(respuesta);
    }

    @Test
    void loginAdministrador() throws Exception {
        assertEquals("ADMIN",
            login("admin@ejemplo.cl").get("rol").asText());
    }

    @Test
    void loginVendedor() throws Exception {
        assertEquals("VENDEDOR",
            login("vendedor@ejemplo.cl").get("rol").asText());
    }

    @Test
    void loginCliente() throws Exception {
        assertEquals("CLIENTE",
            login("cliente@ejemplo.cl").get("rol").asText());
    }

    @Test
    void passwordIncorrecta() throws Exception {
        mvc.perform(post(url + "/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(mapper.writeValueAsString(Map.of(
                "email", "admin@ejemplo.cl",
                "password", "incorrecta"
            ))))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void administradorAutorizado() throws Exception {
        String token = login("admin@ejemplo.cl")
            .get("token").asText();

        mvc.perform(get(url + "/admin")
            .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());
    }

    @Test
    void clienteBloqueado() throws Exception {
        String token = login("cliente@ejemplo.cl")
            .get("token").asText();

        mvc.perform(get(url + "/admin")
            .header("Authorization", "Bearer " + token))
            .andExpect(status().isForbidden());
    }

    @Test
    void accesoSinToken() throws Exception {
        mvc.perform(get(url + "/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void vendedorAutorizado() throws Exception {
        String token = login("vendedor@ejemplo.cl")
            .get("token").asText();

        mvc.perform(get(url + "/vendedor")
            .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());
    }

    @Test
    void vendedorSinPermisosAdmin() throws Exception {
        String token = login("vendedor@ejemplo.cl")
            .get("token").asText();

        mvc.perform(get(url + "/admin")
            .header("Authorization", "Bearer " + token))
            .andExpect(status().isForbidden());
    }

    @Test
    void renovarYCerrarSesion() throws Exception {
        String refresh = login("admin@ejemplo.cl")
            .get("refreshToken").asText();

        String body = mapper.writeValueAsString(
            Map.of("refreshToken", refresh));

        String respuesta = mvc.perform(post(url + "/refresh")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();

        JsonNode renovado = mapper.readTree(respuesta);

        mvc.perform(get(url + "/me")
            .header("Authorization", "Bearer " +
                renovado.get("token").asText()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.rol").value("ADMIN"));

        mvc.perform(post(url + "/refresh")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
            .andExpect(status().isUnauthorized());

        String nuevoBody = mapper.writeValueAsString(
            Map.of("refreshToken",
                renovado.get("refreshToken").asText()));

        mvc.perform(post(url + "/logout")
            .contentType(MediaType.APPLICATION_JSON)
            .content(nuevoBody))
            .andExpect(status().isNoContent());

        mvc.perform(post(url + "/refresh")
            .contentType(MediaType.APPLICATION_JSON)
            .content(nuevoBody))
            .andExpect(status().isUnauthorized());
    }
}
