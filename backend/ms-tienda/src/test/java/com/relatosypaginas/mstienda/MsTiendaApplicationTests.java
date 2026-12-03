package com.relatosypaginas.mstienda;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:tienda_test",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "app.jwt.secret=dGVzdC1vbmx5LWtleS1mb3Itand0LXNlY3VyaXR5LXRlc3Rz",
    "tienda.catalogo.inicializar=false"
})
class MsTiendaApplicationTests {

    @Test
    void contextLoads() {
    }
}
