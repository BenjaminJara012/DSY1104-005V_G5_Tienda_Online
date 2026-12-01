package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Services.ReporteService;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.Year;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
public class ReporteController {

    private final ReporteService reporteService;

    // Obtener el resumen general de ventas
    @GetMapping("/resumen")
    public ResumenReporteDTO obtenerResumen() {

        return reporteService.obtenerResumen();
    }

    // Obtener los productos más vendidos
    @GetMapping("/productos-mas-vendidos")
    public List<ProductoVendidoDTO> obtenerProductosMasVendidos() {

        return reporteService.obtenerProductosMasVendidos();
    }

    // Obtener las ventas agrupadas por categoría
    @GetMapping("/ventas-por-categoria")
    public List<VentaCategoriaDTO> obtenerVentasPorCategoria() {

        return reporteService.obtenerVentasPorCategoria();
    }

    // Obtener las ventas mensuales de un año
    @GetMapping("/ventas-mensuales")
    public List<VentaMensualDTO> obtenerVentasMensuales(
            @RequestParam(required = false) Integer anio) {

        return reporteService.obtenerVentasMensuales(
                validarAnio(anio));
    }

    // Obtener las ventas agrupadas por temporada
    @GetMapping("/ventas-por-temporada")
    public List<VentaTemporadaDTO> obtenerVentasPorTemporada(
            @RequestParam(required = false) Integer anio) {

        return reporteService.obtenerVentasPorTemporada(
                validarAnio(anio));
    }

    // Obtener los productos con stock bajo
    @GetMapping("/stock-bajo")
    public List<StockBajoDTO> obtenerProductosStockBajo() {

        return reporteService.obtenerProductosStockBajo();
    }

    // Validar el año solicitado para los reportes
    private int validarAnio(Integer anio) {

        int anioActual = Year.now(
                ZoneId.of("America/Santiago")).getValue();

        if (anio == null) {
            return anioActual;
        }

        if (anio < 2000 || anio > anioActual) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El año debe estar entre 2000 y " + anioActual);
        }

        return anio;
    }
}
