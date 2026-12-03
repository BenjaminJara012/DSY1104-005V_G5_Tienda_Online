package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Exceptions.ConflictoException;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.*;
import com.relatosypaginas.mstienda.Repositories.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrdenServiceTest {

        @Mock
        private OrdenRepository ordenRepository;

        @Mock
        private DetalleOrdenRepository detalleOrdenRepository;

        @Mock
        private ProductoRepository productoRepository;

        @Mock
        private ProductoService productoService;

        @InjectMocks
        private OrdenService ordenService;

        private Producto producto;
        private Orden orden;
        private OrdenRequestDTO solicitud;

        @BeforeEach
        void configurar() {

                producto = new Producto();
                producto.setId(1L);
                producto.setTitulo("Harry Potter");
                producto.setPrecio(new BigDecimal("16990"));
                producto.setOferta(true);
                producto.setDescuento(15);
                producto.setStock(10);
                producto.setActivo(true);

                ClienteRequestDTO cliente = new ClienteRequestDTO();
                cliente.setNombre("Cliente de prueba");
                cliente.setEmail("cliente@example.com");
                cliente.setTelefono("+56912345678");

                EnvioRequestDTO envio = new EnvioRequestDTO();
                envio.setDireccion("Calle de prueba 123");
                envio.setComuna("Santiago");
                envio.setRegion("Metropolitana");

                DetalleOrdenRequestDTO detalle =
                        new DetalleOrdenRequestDTO();

                detalle.setId(1L);
                detalle.setCantidad(2);

                solicitud = new OrdenRequestDTO();
                solicitud.setCliente(cliente);
                solicitud.setEnvio(envio);
                solicitud.setProductos(List.of(detalle));

                orden = new Orden();
                orden.setId(1L);
                orden.setCodigo("ORD-PRUEBA");
                orden.setFecha(Instant.now());
                orden.setTotal(new BigDecimal("28884"));
                orden.setEstadoPago("aprobado");
                orden.setEstadoPedido("pendiente");
                orden.setMetodoPago("simulado");
        }

        // 1. Confirmar una compra correctamente
        @Test
        void confirmarCompraExitosa() {
                when(productoRepository.buscarPorIdConBloqueo(1L))
                        .thenReturn(Optional.of(producto));

                when(productoService.calcularPrecioFinal(producto))
                        .thenReturn(new BigDecimal("14442"));

                when(ordenRepository.save(any(Orden.class)))
                        .thenAnswer(invocation -> {
                        Orden guardada = invocation.getArgument(0);
                        guardada.setId(1L);
                        return guardada;
                        });

                when(detalleOrdenRepository.saveAll(anyList()))
                        .thenAnswer(invocation -> invocation.getArgument(0));

                OrdenResponseDTO respuesta =
                        ordenService.confirmarCompra(solicitud, 1L);

                assertEquals(new BigDecimal("28884"),
                        respuesta.getTotal());

                assertEquals(8, producto.getStock());
                assertEquals("aprobado", respuesta.getEstadoPago());
                assertEquals("pendiente", respuesta.getEstadoPedido());
                assertEquals(1, respuesta.getProductos().size());
                assertTrue(respuesta.getId().startsWith("ORD-"));

                verify(ordenRepository).save(argThat(
                ordenGuardada ->
                        Long.valueOf(1L).equals(
                                ordenGuardada.getUsuarioId())
                ));
                verify(detalleOrdenRepository).saveAll(anyList());
                verify(productoRepository).save(producto);
                }

        // 2. Rechazar una compra sin stock suficiente
        @Test
        void rechazarStockInsuficiente() {

                producto.setStock(1);

                when(productoRepository.buscarPorIdConBloqueo(1L))
                        .thenReturn(Optional.of(producto));

                assertThrows(ConflictoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                assertEquals(1, producto.getStock());

                verify(ordenRepository, never()).save(any());
        }

        // 3. Rechazar un producto inexistente
        @Test
        void rechazarProductoInexistente() {

                when(productoRepository.buscarPorIdConBloqueo(1L))
                        .thenReturn(Optional.empty());

                assertThrows(RecursoNoEncontradoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                verify(ordenRepository, never()).save(any());
        }

        // 4. Rechazar un producto desactivado
        @Test
        void rechazarProductoInactivo() {

                producto.setActivo(false);

                when(productoRepository.buscarPorIdConBloqueo(1L))
                        .thenReturn(Optional.of(producto));

                assertThrows(ConflictoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                verify(ordenRepository, never()).save(any());
        }

        // 5. Rechazar un carrito vacío
        @Test
        void rechazarCarritoVacio() {

                solicitud.setProductos(List.of());

                assertThrows(ConflictoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                verifyNoInteractions(productoRepository);
        }

        // 6. Rechazar productos duplicados
        @Test
        void rechazarProductosDuplicados() {

                DetalleOrdenRequestDTO detalle =
                        solicitud.getProductos().get(0);

                solicitud.setProductos(List.of(detalle, detalle));

                assertThrows(ConflictoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                verifyNoInteractions(productoRepository);
        }

        // 7. Rechazar cantidades negativas
        @Test
        void rechazarCantidadNegativa() {

                solicitud.getProductos().get(0).setCantidad(-2);

                assertThrows(ConflictoException.class,
                        () -> ordenService.confirmarCompra(solicitud, 1L));

                verifyNoInteractions(productoRepository);
        }

        // 8. Buscar una orden existente
        @Test
        void buscarOrdenExistente() {

                when(ordenRepository.findByCodigo("ORD-PRUEBA"))
                        .thenReturn(Optional.of(orden));

                when(detalleOrdenRepository.findByOrden_Id(1L))
                        .thenReturn(List.of());

                OrdenResponseDTO respuesta =
                        ordenService.buscarPorCodigo("ORD-PRUEBA");

                assertEquals("ORD-PRUEBA", respuesta.getId());
                assertEquals(new BigDecimal("28884"),
                        respuesta.getTotal());
        }

        // 9. Actualizar correctamente el estado
        @Test
        void actualizarEstadoCorrectamente() {

                EstadoOrdenRequestDTO dto =
                        new EstadoOrdenRequestDTO();

                dto.setEstadoPedido("preparando");

                when(ordenRepository
                        .buscarPorCodigoConBloqueo("ORD-PRUEBA"))
                        .thenReturn(Optional.of(orden));

                when(ordenRepository.save(orden))
                        .thenReturn(orden);

                when(detalleOrdenRepository.findByOrden_Id(1L))
                        .thenReturn(List.of());

                OrdenResponseDTO respuesta =
                        ordenService.actualizarEstado("ORD-PRUEBA", dto);

                assertEquals("preparando", respuesta.getEstadoPedido());

                verify(ordenRepository).save(orden);
        }

        // 10. Impedir que se salten estados
        @Test
        void rechazarTransicionInvalida() {

                EstadoOrdenRequestDTO dto =
                        new EstadoOrdenRequestDTO();

                dto.setEstadoPedido("entregado");

                when(ordenRepository
                        .buscarPorCodigoConBloqueo("ORD-PRUEBA"))
                        .thenReturn(Optional.of(orden));

                assertThrows(ConflictoException.class,
                        () -> ordenService.actualizarEstado(
                                "ORD-PRUEBA", dto));

                assertEquals("pendiente", orden.getEstadoPedido());

                verify(ordenRepository, never()).save(any());
        }


        @Test
        void listarOrdenesDelUsuario() {

        orden.setUsuarioId(1L);

        when(ordenRepository.findByUsuarioIdOrderByFechaDesc(1L))
                .thenReturn(List.of(orden));

        when(detalleOrdenRepository.findByOrden_Id(1L))
                .thenReturn(List.of());

        List<OrdenResponseDTO> respuesta =
                ordenService.listarPorUsuario(1L);

        assertEquals(1, respuesta.size());
        assertEquals("ORD-PRUEBA", respuesta.get(0).getId());

        verify(ordenRepository)
                .findByUsuarioIdOrderByFechaDesc(1L);

        verify(ordenRepository, never())
                .findAllByOrderByFechaDesc();
        }

        @Test
        void listarUsuarioSinOrdenes() {

        when(ordenRepository.findByUsuarioIdOrderByFechaDesc(2L))
                .thenReturn(List.of());

        List<OrdenResponseDTO> respuesta =
                ordenService.listarPorUsuario(2L);

        assertTrue(respuesta.isEmpty());

        verifyNoInteractions(detalleOrdenRepository);
        }

        @Test
        void buscarOrdenPropia() {

        orden.setUsuarioId(1L);

        when(ordenRepository.findByCodigoAndUsuarioId(
                "ORD-PRUEBA", 1L))
                .thenReturn(Optional.of(orden));

        when(detalleOrdenRepository.findByOrden_Id(1L))
                .thenReturn(List.of());

        OrdenResponseDTO respuesta =
                ordenService.buscarPorCodigoYUsuario(
                        "ORD-PRUEBA", 1L);

        assertEquals("ORD-PRUEBA", respuesta.getId());
        assertEquals(new BigDecimal("28884"),
                respuesta.getTotal());
        }

        @Test
        void rechazarConsultaOrdenAjena() {

        when(ordenRepository.findByCodigoAndUsuarioId(
                "ORD-PRUEBA", 2L))
                .thenReturn(Optional.empty());

        assertThrows(RecursoNoEncontradoException.class,
                () -> ordenService.buscarPorCodigoYUsuario(
                        "ORD-PRUEBA", 2L));

        verify(ordenRepository, never())
                .findByCodigo(anyString());

        verifyNoInteractions(detalleOrdenRepository);
        }

        @Test
        void rechazarCompraSinUsuario() {

        assertThrows(IllegalArgumentException.class,
                () -> ordenService.confirmarCompra(
                        solicitud, null));

        verifyNoInteractions(
                ordenRepository,
                detalleOrdenRepository,
                productoRepository,
                productoService);
        }

        @Test
        void rechazarCompraConUsuarioInvalido() {

        assertThrows(IllegalArgumentException.class,
                () -> ordenService.confirmarCompra(
                        solicitud, 0L));

        assertThrows(IllegalArgumentException.class,
                () -> ordenService.confirmarCompra(
                        solicitud, -1L));

        verifyNoInteractions(
                ordenRepository,
                detalleOrdenRepository,
                productoRepository,
                productoService);
        }
}