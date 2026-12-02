package com.relatosypaginas.mstienda;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
    "app.jwt.secret=dGVzdC1vbmx5LWtleS1mb3Itand0LXNlY3VyaXR5LXRlc3Rz",
    "tienda.catalogo.inicializar=false"
})
class MsTiendaApplicationTests {

    @Test
    void contextLoads() {
    }
}