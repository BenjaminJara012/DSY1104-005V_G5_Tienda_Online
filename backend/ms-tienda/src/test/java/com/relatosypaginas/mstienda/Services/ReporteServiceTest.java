package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Models.Orden;
import com.relatosypaginas.mstienda.Repositories.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReporteServiceTest {

    @Mock
    private OrdenRepository ordenRepository;

    @Mock
    private DetalleOrdenRepository detalleOrdenRepository;

    @Mock
    private ProductoRepository productoRepository;

    @InjectMocks
    private ReporteService reporteService;

    @Test
    void obtenerResumenCorrectamente() {

        when(ordenRepository.obtenerIngresosTotales())
                .thenReturn(new BigDecimal("112391"));

        when(ordenRepository.contarOrdenesAprobadas())
                .thenReturn(2L);

        when(detalleOrdenRepository.obtenerUnidadesVendidas())
                .thenReturn(8L);

        when(productoRepository.countByActivoTrue())
                .thenReturn(10L);

        when(productoRepository
                .countByActivoTrueAndStockLessThanEqual(5))
                .thenReturn(1L);

        ResumenReporteDTO resultado =
                reporteService.obtenerResumen();

        assertEquals(new BigDecimal("112391"),
                resultado.getIngresosTotales());

        assertEquals(2L, resultado.getTotalOrdenes());
        assertEquals(8L, resultado.getUnidadesVendidas());
        assertEquals(10L, resultado.getProductosActivos());
        assertEquals(1L, resultado.getProductosStockBajo());
    }

    @Test
    void obtenerResumenSinVentas() {

        when(ordenRepository.obtenerIngresosTotales())
                .thenReturn(BigDecimal.ZERO);

        when(ordenRepository.contarOrdenesAprobadas())
                .thenReturn(0L);

        when(detalleOrdenRepository.obtenerUnidadesVendidas())
                .thenReturn(0L);

        when(productoRepository.countByActivoTrue())
                .thenReturn(10L);

        when(productoRepository
                .countByActivoTrueAndStockLessThanEqual(5))
                .thenReturn(0L);

        ResumenReporteDTO resultado =
                reporteService.obtenerResumen();

        assertEquals(BigDecimal.ZERO,
                resultado.getIngresosTotales());

        assertEquals(0L, resultado.getTotalOrdenes());
        assertEquals(0L, resultado.getUnidadesVendidas());
        assertEquals(10L, resultado.getProductosActivos());
        assertEquals(0L, resultado.getProductosStockBajo());
    }

    @Test
    void obtenerProductosMasVendidosCorrectamente() {

        List<ProductoVendidoDTO> productos = List.of(
                new ProductoVendidoDTO(
                        1L,
                        "Harry Potter y la Piedra Filosofal",
                        7L,
                        new BigDecimal("101094")
                ),
                new ProductoVendidoDTO(
                        8L,
                        "El Resplandor",
                        1L,
                        new BigDecimal("11297")
                )
        );

        when(detalleOrdenRepository.obtenerProductosMasVendidos())
                .thenReturn(productos);

        List<ProductoVendidoDTO> resultado =
                reporteService.obtenerProductosMasVendidos();

        assertEquals(2, resultado.size());
        assertEquals(1L, resultado.get(0).getProductoId());
        assertEquals(7L, resultado.get(0).getUnidadesVendidas());

        assertEquals(new BigDecimal("101094"),
                resultado.get(0).getIngresos());

        assertEquals(8L, resultado.get(1).getProductoId());
        assertEquals(1L, resultado.get(1).getUnidadesVendidas());

        verify(detalleOrdenRepository)
                .obtenerProductosMasVendidos();
    }

    @Test
    void obtenerVentasPorCategoriaCorrectamente() {

        List<VentaCategoriaDTO> categorias = List.of(
                new VentaCategoriaDTO(
                        "Fantasía",
                        7L,
                        new BigDecimal("101094")
                ),
                new VentaCategoriaDTO(
                        "Terror",
                        1L,
                        new BigDecimal("11297")
                )
        );

        when(detalleOrdenRepository.obtenerVentasPorCategoria())
                .thenReturn(categorias);

        List<VentaCategoriaDTO> resultado =
                reporteService.obtenerVentasPorCategoria();

        assertEquals(2, resultado.size());

        assertEquals("Fantasía",
                resultado.get(0).getCategoria());

        assertEquals(7L,
                resultado.get(0).getUnidadesVendidas());

        assertEquals(new BigDecimal("101094"),
                resultado.get(0).getIngresos());

        assertEquals("Terror",
                resultado.get(1).getCategoria());

        assertEquals(new BigDecimal("11297"),
                resultado.get(1).getIngresos());

        verify(detalleOrdenRepository)
                .obtenerVentasPorCategoria();
    }

    @Test
    void obtenerVentasMensualesCorrectamente() {

        List<Orden> ordenes = List.of(
                crearOrden("2026-01-15T15:00:00Z", "20000"),
                crearOrden("2026-01-20T15:00:00Z", "30000"),
                crearOrden("2026-12-01T15:00:00Z", "40000")
        );

        when(ordenRepository.obtenerOrdenesPorPeriodo(
                any(Instant.class), any(Instant.class)))
                .thenReturn(ordenes);

        List<VentaMensualDTO> resultado =
                reporteService.obtenerVentasMensuales(2026);

        assertEquals(12, resultado.size());

        VentaMensualDTO enero = resultado.get(0);

        assertEquals(2026, enero.getAnio());
        assertEquals(1, enero.getMes());
        assertEquals(2L, enero.getTotalOrdenes());

        assertEquals(new BigDecimal("50000"),
                enero.getIngresos());

        VentaMensualDTO febrero = resultado.get(1);

        assertEquals(0L, febrero.getTotalOrdenes());
        assertEquals(BigDecimal.ZERO, febrero.getIngresos());

        VentaMensualDTO diciembre = resultado.get(11);

        assertEquals(12, diciembre.getMes());
        assertEquals(1L, diciembre.getTotalOrdenes());

        assertEquals(new BigDecimal("40000"),
                diciembre.getIngresos());
    }

    @Test
    void obtenerVentasMensualesSinVentas() {

        when(ordenRepository.obtenerOrdenesPorPeriodo(
                any(Instant.class), any(Instant.class)))
                .thenReturn(List.of());

        List<VentaMensualDTO> resultado =
                reporteService.obtenerVentasMensuales(2025);

        assertEquals(12, resultado.size());

        for (int i = 0; i < 12; i++) {

            VentaMensualDTO mes = resultado.get(i);

            assertEquals(2025, mes.getAnio());
            assertEquals(i + 1, mes.getMes());
            assertEquals(0L, mes.getTotalOrdenes());
            assertEquals(BigDecimal.ZERO, mes.getIngresos());
        }
    }

    @Test
    void obtenerVentasPorTemporadaCorrectamente() {

        List<Orden> ordenes = List.of(
                crearOrden("2026-01-15T15:00:00Z", "10000"),
                crearOrden("2026-04-15T15:00:00Z", "20000"),
                crearOrden("2026-07-15T15:00:00Z", "30000"),
                crearOrden("2026-10-15T15:00:00Z", "40000"),
                crearOrden("2026-12-15T15:00:00Z", "50000")
        );

        when(ordenRepository.obtenerOrdenesPorPeriodo(
                any(Instant.class), any(Instant.class)))
                .thenReturn(ordenes);

        List<VentaTemporadaDTO> resultado =
                reporteService.obtenerVentasPorTemporada(2026);

        assertEquals(4, resultado.size());

        assertEquals("Verano", resultado.get(0).getTemporada());
        assertEquals(2L, resultado.get(0).getTotalOrdenes());

        assertEquals(new BigDecimal("60000"),
                resultado.get(0).getIngresos());

        assertEquals("Otoño", resultado.get(1).getTemporada());
        assertEquals(1L, resultado.get(1).getTotalOrdenes());

        assertEquals(new BigDecimal("20000"),
                resultado.get(1).getIngresos());

        assertEquals("Invierno", resultado.get(2).getTemporada());
        assertEquals(1L, resultado.get(2).getTotalOrdenes());

        assertEquals(new BigDecimal("30000"),
                resultado.get(2).getIngresos());

        assertEquals("Primavera", resultado.get(3).getTemporada());
        assertEquals(1L, resultado.get(3).getTotalOrdenes());

        assertEquals(new BigDecimal("40000"),
                resultado.get(3).getIngresos());
    }

    @Test
    void obtenerVentasPorTemporadaSinVentas() {

        when(ordenRepository.obtenerOrdenesPorPeriodo(
                any(Instant.class), any(Instant.class)))
                .thenReturn(List.of());

        List<VentaTemporadaDTO> resultado =
                reporteService.obtenerVentasPorTemporada(2025);

        assertEquals(4, resultado.size());

        assertEquals("Verano", resultado.get(0).getTemporada());
        assertEquals("Otoño", resultado.get(1).getTemporada());
        assertEquals("Invierno", resultado.get(2).getTemporada());
        assertEquals("Primavera", resultado.get(3).getTemporada());

        for (VentaTemporadaDTO temporada : resultado) {

            assertEquals(0L, temporada.getTotalOrdenes());

            assertEquals(BigDecimal.ZERO,
                    temporada.getIngresos());
        }
    }

    @Test
    void obtenerProductosStockBajoCorrectamente() {

        List<StockBajoDTO> productos = List.of(
                new StockBajoDTO(
                        1L,
                        "Harry Potter y la Piedra Filosofal",
                        "Fantasía",
                        3
                )
        );

        when(productoRepository.obtenerProductosStockBajo(5))
                .thenReturn(productos);

        List<StockBajoDTO> resultado =
                reporteService.obtenerProductosStockBajo();

        assertEquals(1, resultado.size());
        assertEquals(1L, resultado.get(0).getProductoId());
        assertEquals(3, resultado.get(0).getStock());
        assertEquals("Fantasía", resultado.get(0).getCategoria());

        verify(productoRepository)
                .obtenerProductosStockBajo(5);
    }

    @Test
    void obtenerVentasMensualesRespetandoZonaHoraria() {

        List<Orden> ordenes = List.of(
                crearOrden("2026-12-01T01:00:00Z", "15000")
        );

        when(ordenRepository.obtenerOrdenesPorPeriodo(
                any(Instant.class), any(Instant.class)))
                .thenReturn(ordenes);

        List<VentaMensualDTO> resultado =
                reporteService.obtenerVentasMensuales(2026);

        VentaMensualDTO noviembre = resultado.get(10);
        VentaMensualDTO diciembre = resultado.get(11);

        assertEquals(1L, noviembre.getTotalOrdenes());

        assertEquals(new BigDecimal("15000"),
                noviembre.getIngresos());

        assertEquals(0L, diciembre.getTotalOrdenes());
        assertEquals(BigDecimal.ZERO, diciembre.getIngresos());

        verify(ordenRepository).obtenerOrdenesPorPeriodo(
                Instant.parse("2026-01-01T03:00:00Z"),
                Instant.parse("2027-01-01T03:00:00Z")
        );
    }

    private Orden crearOrden(String fecha, String total) {

        Orden orden = new Orden();

        orden.setFecha(Instant.parse(fecha));
        orden.setTotal(new BigDecimal(total));
        orden.setEstadoPago("aprobado");

        return orden;
    }
}
