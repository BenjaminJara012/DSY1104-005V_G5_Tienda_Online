
package com.relatosypaginas.mstienda.Config;

import com.relatosypaginas.mstienda.Controllers.ProductoController;
import com.relatosypaginas.mstienda.Controllers.ReporteController;
import com.relatosypaginas.mstienda.Controllers.OrdenController;
import com.relatosypaginas.mstienda.Services.ProductoService;
import com.relatosypaginas.mstienda.Services.ReporteService;
import com.relatosypaginas.mstienda.Services.OrdenService;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;

import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;


import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;

@WebMvcTest(controllers = {
        ProductoController.class,
        ReporteController.class,
        OrdenController.class
})
@EnableWebSecurity
@Import(SecurityConfig.class)
@TestPropertySource(properties = {
        "app.jwt.secret=dGVzdC1vbmx5LWtleS1mb3Itand0LXNlY3VyaXR5LXRlc3Rz",
        "app.jwt.issuer=ms-auth"
})
class SecurityConfigTest {

    // Clave ficticia utilizada exclusivamente en pruebas.
    private static final String JWT_SECRET =
            "dGVzdC1vbmx5LWtleS1mb3Itand0LXNlY3VyaXR5LXRlc3Rz";

        @Autowired
        private MockMvc mockMvc;

        @MockitoBean
        private ProductoService productoService;

        @MockitoBean
        private ReporteService reporteService;

        @MockitoBean
        private OrdenService ordenService;

        // Generar un JWT firmado para simular ms-auth.
        private String generarToken(
                String rol,
                Long usuarioId,
                boolean expirado
        ) throws Exception {

                Instant ahora = Instant.now();

                JWTClaimsSet claims = new JWTClaimsSet.Builder()
                        .issuer("ms-auth")
                        .subject("prueba@ejemplo.cl")
                        .claim("id", usuarioId)
                        .claim("nombre", "Usuario de prueba")
                        .claim("rol", rol)
                        .issueTime(Date.from(ahora.minusSeconds(600)))
                        .expirationTime(Date.from(
                                expirado
                                        ? ahora.minusSeconds(300)
                                        : ahora.plusSeconds(900)
                        ))
                        .build();

                SignedJWT jwt = new SignedJWT(
                        new JWSHeader(JWSAlgorithm.HS256),
                        claims
                );

                jwt.sign(new MACSigner(
                        Base64.getDecoder().decode(JWT_SECRET)
                ));

                return "Bearer " + jwt.serialize();
        }

        // 1. El catálogo debe ser público.
        @Test
        void permitirConsultaCatalogoSinToken() throws Exception {

                mockMvc.perform(get("/api/v1/productos"))
                        .andExpect(status().isOk());
        }

        // 2. Los reportes requieren autenticación.
        @Test
        void rechazarReportesSinToken() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen"))
                        .andExpect(status().isUnauthorized());
        }

        // 3. Rechazar tokens inválidos.
        @Test
        void rechazarTokenInvalido() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen")
                                .header("Authorization", "Bearer token-invalido"))
                        .andExpect(status().isUnauthorized());
        }

        // 4. Rechazar tokens expirados.
        @Test
        void rechazarTokenExpirado() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen")
                                .header("Authorization",
                                        generarToken("ADMIN", 1L, true)))
                        .andExpect(status().isUnauthorized());
        }

        // 5. El administrador puede consultar reportes.
        @Test
        void permitirReportesAdministrador() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen")
                                .header("Authorization",
                                        generarToken("ADMIN", 1L, false)))
                        .andExpect(status().isOk());

                verify(reporteService).obtenerResumen();
        }

        // 6. El cliente no puede consultar reportes.
        @Test
        void rechazarReportesCliente() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen")
                                .header("Authorization",
                                        generarToken("CLIENTE", 3L, false)))
                        .andExpect(status().isForbidden());

                verifyNoInteractions(reporteService);
        }

        // 7. El vendedor no puede consultar reportes.
        @Test
        void rechazarReportesVendedor() throws Exception {

                mockMvc.perform(get("/api/v1/reportes/resumen")
                                .header("Authorization",
                                        generarToken("VENDEDOR", 2L, false)))
                        .andExpect(status().isForbidden());

                verifyNoInteractions(reporteService);
        }

        // 8. El cliente no puede modificar productos.
        @Test
        void rechazarModificarProductoCliente() throws Exception {

                mockMvc.perform(put("/api/v1/productos/1")
                                .header("Authorization",
                                        generarToken("CLIENTE", 3L, false))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"))
                        .andExpect(status().isForbidden());

                verifyNoInteractions(productoService);
        }

        // 9. El vendedor no puede modificar productos.
        @Test
        void rechazarModificarProductoVendedor() throws Exception {

                mockMvc.perform(put("/api/v1/productos/1")
                                .header("Authorization",
                                        generarToken("VENDEDOR", 2L, false))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"))
                        .andExpect(status().isForbidden());

                verifyNoInteractions(productoService);
        }

        // 10. El administrador no puede registrar compras.
        @Test
        void rechazarCompraAdministrador() throws Exception {

                mockMvc.perform(post("/api/v1/ordenes")
                                .header("Authorization",
                                        generarToken("ADMIN", 1L, false))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"))
                        .andExpect(status().isForbidden());

                verifyNoInteractions(ordenService);
        }

        // 11. El historial utiliza el identificador del JWT.
        @Test
        void permitirHistorialPropio() throws Exception {

                when(ordenService.listarPorUsuario(3L))
                        .thenReturn(List.of());

                mockMvc.perform(get("/api/v1/ordenes/mis-ordenes")
                                .header("Authorization",
                                        generarToken("CLIENTE", 3L, false)))
                        .andExpect(status().isOk());

                verify(ordenService).listarPorUsuario(3L);
                verify(ordenService, never()).listar();
        }

        // 12. Un cliente no puede consultar una orden ajena.
        @Test
        void rechazarConsultaOrdenAjena() throws Exception {

                when(ordenService.buscarPorCodigoYUsuario("ORD-PRUEBA", 4L))
                        .thenThrow(new RecursoNoEncontradoException(
                                "Orden no encontrada"
                        ));

                mockMvc.perform(get("/api/v1/ordenes/ORD-PRUEBA")
                                .header("Authorization",
                                        generarToken("CLIENTE", 4L, false)))
                        .andExpect(status().isNotFound());

                verify(ordenService)
                        .buscarPorCodigoYUsuario("ORD-PRUEBA", 4L);

                verify(ordenService, never())
                        .buscarPorCodigo(anyString());
        }

        // 13. Permitir solicitudes CORS desde React.
        @Test
        void permitirCorsFrontend() throws Exception {

                mockMvc.perform(options("/api/v1/ordenes")
                                .header("Origin", "http://localhost:5173")
                                .header("Access-Control-Request-Method", "POST")
                                .header("Access-Control-Request-Headers",
                                        "authorization,content-type"))
                        .andExpect(status().isOk())
                        .andExpect(header().string(
                                "Access-Control-Allow-Origin",
                                "http://localhost:5173"
                        ));
        }

        // 14. Rechazar solicitudes CORS no autorizadas.
        @Test
        void rechazarCorsOrigenNoAutorizado() throws Exception {

                mockMvc.perform(options("/api/v1/ordenes")
                                .header("Origin",
                                        "http://sitio-no-autorizado.example")
                                .header("Access-Control-Request-Method", "POST")
                                .header("Access-Control-Request-Headers",
                                        "authorization,content-type"))
                        .andExpect(status().isForbidden());
        }


        // 15. El listado administrativo requiere autenticación.
        @Test
        void rechazarListadoCompletoSinToken() throws Exception {

        mockMvc.perform(get("/api/v1/productos/todos"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(productoService);
        }

        // 16. El cliente no puede consultar productos inactivos.
        @Test
        void rechazarListadoCompletoCliente() throws Exception {

        mockMvc.perform(get("/api/v1/productos/todos")
                .header("Authorization",
                        generarToken("CLIENTE", 3L, false)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(productoService);
        }

        // 17. El vendedor no puede consultar el listado administrativo.
        @Test
        void rechazarListadoCompletoVendedor() throws Exception {

        mockMvc.perform(get("/api/v1/productos/todos")
                .header("Authorization",
                generarToken("VENDEDOR", 2L, false)))
                .andExpect(status().isForbidden());

                verifyNoInteractions(productoService);
        }

        // 18. El administrador puede consultar todos los productos.
        @Test
        void permitirListadoCompletoAdministrador() throws Exception {

        mockMvc.perform(get("/api/v1/productos/todos")
                 .header("Authorization",
                        generarToken("ADMIN", 1L, false)))
                        .andExpect(status().isOk());
        }



        // 19. El vendedor puede consultar los productos activos.
        @Test
        void permitirCatalogoVendedor() throws Exception {

        mockMvc.perform(get("/api/v1/productos")
                .header("Authorization",
                        generarToken("VENDEDOR", 2L, false)))
                .andExpect(status().isOk());
        }

        // 20. El vendedor puede consultar el detalle de un producto.
        @Test
        void permitirDetalleProductoVendedor() throws Exception {

        mockMvc.perform(get("/api/v1/productos/1")
                .header("Authorization",
                        generarToken("VENDEDOR", 2L, false)))
                .andExpect(status().isOk());
        }

        // 21. El vendedor puede consultar todas las órdenes.
        @Test
        void permitirListadoOrdenesVendedor() throws Exception {

        when(ordenService.listar())
                .thenReturn(List.of());

        mockMvc.perform(get("/api/v1/ordenes")
                .header("Authorization",
                        generarToken("VENDEDOR", 2L, false)))
                .andExpect(status().isOk());

        verify(ordenService).listar();
        }

        // 22. El vendedor puede consultar una orden individual.
        @Test
        void permitirDetalleOrdenVendedor() throws Exception {

        mockMvc.perform(get("/api/v1/ordenes/ORD-PRUEBA")
                .header("Authorization",
                        generarToken("VENDEDOR", 2L, false)))
                .andExpect(status().isOk());

        verify(ordenService).buscarPorCodigo("ORD-PRUEBA");
        }

        // 23. El vendedor no puede modificar estados de pedidos.
        @Test
        void rechazarActualizarOrdenVendedor() throws Exception {

        mockMvc.perform(patch("/api/v1/ordenes/ORD-PRUEBA/estado")
                .header("Authorization",
                        generarToken("VENDEDOR", 2L, false))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                                "estadoPedido": "preparando"
                        }
                        """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(ordenService);
        }

        // 24. El cliente tampoco puede modificar estados.
        @Test
        void rechazarActualizarOrdenCliente() throws Exception {

        mockMvc.perform(patch("/api/v1/ordenes/ORD-PRUEBA/estado")
                .header("Authorization",
                        generarToken("CLIENTE", 3L, false))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                                "estadoPedido": "preparando"
                        }
                        """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(ordenService);
        }

        // 25. La actualización requiere autenticación.
        @Test
        void rechazarActualizarOrdenSinToken() throws Exception {

        mockMvc.perform(patch("/api/v1/ordenes/ORD-PRUEBA/estado")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                                "estadoPedido": "preparando"
                        }
                        """))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(ordenService);
        }

        // 26. El administrador puede acceder a la actualización.
        @Test
        void permitirActualizarOrdenAdministrador() throws Exception {

        mockMvc.perform(patch("/api/v1/ordenes/ORD-PRUEBA/estado")
                .header("Authorization",
                        generarToken("ADMIN", 1L, false))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                                "estadoPedido": "preparando"
                        }
                        """))
                .andExpect(status().isOk());
        }


}
