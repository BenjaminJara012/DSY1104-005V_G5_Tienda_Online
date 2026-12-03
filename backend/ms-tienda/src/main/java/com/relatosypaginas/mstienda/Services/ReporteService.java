package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Models.Orden;
import com.relatosypaginas.mstienda.Repositories.*;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReporteService {

    private final OrdenRepository ordenRepository;
    private final DetalleOrdenRepository detalleOrdenRepository;
    private final ProductoRepository productoRepository;

    private static final int LIMITE_STOCK_BAJO = 5;

    private static final ZoneId ZONA_CHILE =
            ZoneId.of("America/Santiago");

    // Obtener los indicadores generales de la tienda
    public ResumenReporteDTO obtenerResumen() {

        return new ResumenReporteDTO(
                ordenRepository.obtenerIngresosTotales(),
                ordenRepository.contarOrdenesAprobadas(),
                detalleOrdenRepository.obtenerUnidadesVendidas(),
                productoRepository.countByActivoTrue(),
                productoRepository
                        .countByActivoTrueAndStockLessThanEqual(
                                LIMITE_STOCK_BAJO)
        );
    }

    // Obtener el ranking de productos más vendidos
    public List<ProductoVendidoDTO> obtenerProductosMasVendidos() {

        return detalleOrdenRepository.obtenerProductosMasVendidos();
    }

    // Obtener las ventas agrupadas por categoría
    public List<VentaCategoriaDTO> obtenerVentasPorCategoria() {

        return detalleOrdenRepository.obtenerVentasPorCategoria();
    }

    // Obtener las ventas de los doce meses de un año
    public List<VentaMensualDTO> obtenerVentasMensuales(int anio) {

        List<Orden> ordenes = obtenerOrdenesDelAnio(anio);

        List<VentaMensualDTO> resultado = new ArrayList<>();

        for (int mes = 1; mes <= 12; mes++) {

            final int mesActual = mes;

            List<Orden> ordenesMes = ordenes.stream()
                    .filter(orden -> orden.getFecha()
                            .atZone(ZONA_CHILE)
                            .getMonthValue() == mesActual)
                    .toList();

            resultado.add(new VentaMensualDTO(
                    anio,
                    mes,
                    (long) ordenesMes.size(),
                    calcularIngresos(ordenesMes)
            ));
        }

        return resultado;
    }

    // Agrupar las ventas según las estaciones del año
    public List<VentaTemporadaDTO> obtenerVentasPorTemporada(int anio) {

        List<Orden> ordenes = obtenerOrdenesDelAnio(anio);

        List<String> temporadas = List.of(
                "Verano",
                "Otoño",
                "Invierno",
                "Primavera"
        );

        List<VentaTemporadaDTO> resultado = new ArrayList<>();

        for (String temporada : temporadas) {

            List<Orden> ordenesTemporada = ordenes.stream()
                    .filter(orden -> {

                        int mes = orden.getFecha()
                                .atZone(ZONA_CHILE)
                                .getMonthValue();

                        return obtenerTemporada(mes)
                                .equals(temporada);
                    })
                    .toList();

            resultado.add(new VentaTemporadaDTO(
                    temporada,
                    (long) ordenesTemporada.size(),
                    calcularIngresos(ordenesTemporada)
            ));
        }

        return resultado;
    }

    // Obtener los productos próximos a agotarse
    public List<StockBajoDTO> obtenerProductosStockBajo() {

        return productoRepository.obtenerProductosStockBajo(
                LIMITE_STOCK_BAJO);
    }

    // Obtener las órdenes aprobadas de un año determinado
    private List<Orden> obtenerOrdenesDelAnio(int anio) {

        Instant inicio = LocalDate.of(anio, 1, 1)
                .atStartOfDay(ZONA_CHILE)
                .toInstant();

        Instant fin = LocalDate.of(anio + 1, 1, 1)
                .atStartOfDay(ZONA_CHILE)
                .toInstant();

        return ordenRepository.obtenerOrdenesPorPeriodo(
                inicio, fin);
    }

    // Calcular los ingresos de un conjunto de órdenes
    private BigDecimal calcularIngresos(List<Orden> ordenes) {

        return ordenes.stream()
                .map(Orden::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // Identificar la temporada correspondiente a cada mes
    private String obtenerTemporada(int mes) {

        return switch (mes) {
            case 12, 1, 2 -> "Verano";
            case 3, 4, 5 -> "Otoño";
            case 6, 7, 8 -> "Invierno";
            case 9, 10, 11 -> "Primavera";
            default -> throw new IllegalArgumentException(
                    "Mes inválido");
        };
    }
}
