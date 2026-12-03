package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Services.ReporteService;

import lombok.RequiredArgsConstructor;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.Year;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reportes")
@RequiredArgsConstructor
@Tag(
    name = "Reportes",
    description = "Indicadores estadísticos de ventas e inventario. "
                + "Acceso exclusivo para administradores."
)
@SecurityRequirement(name = "bearerAuth")
public class ReporteController {

    private final ReporteService reporteService;

    // Obtener el resumen general de ventas.
    @Operation(
        summary = "Obtener resumen general",
        description = "Recupera los ingresos totales, cantidad de órdenes, "
                    + "unidades vendidas, productos activos y productos con stock bajo."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Resumen recuperado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/resumen")
    public ResumenReporteDTO obtenerResumen() {

        return reporteService.obtenerResumen();
    }

    // Obtener los productos más vendidos.
    @Operation(
        summary = "Obtener productos más vendidos",
        description = "Recupera el ranking de productos según las unidades "
                    + "vendidas y los ingresos generados por ventas aprobadas."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Reporte recuperado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/productos-mas-vendidos")
    public List<ProductoVendidoDTO> obtenerProductosMasVendidos() {

        return reporteService.obtenerProductosMasVendidos();
    }

    // Obtener las ventas agrupadas por categoría.
    @Operation(
        summary = "Obtener ventas por categoría",
        description = "Agrupa las unidades vendidas y los ingresos "
                    + "generados según la categoría actual de los productos."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Reporte recuperado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/ventas-por-categoria")
    public List<VentaCategoriaDTO> obtenerVentasPorCategoria() {

        return reporteService.obtenerVentasPorCategoria();
    }

    // Obtener las ventas mensuales de un año.
    @Operation(
        summary = "Obtener ventas mensuales",
        description = "Recupera la cantidad de órdenes y los ingresos "
                    + "de cada mes del año seleccionado. "
                    + "Si no se indica un año, utiliza el año actual."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Reporte recuperado"),
        @ApiResponse(responseCode = "400", description = "Año inválido"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/ventas-mensuales")
    public List<VentaMensualDTO> obtenerVentasMensuales(
            @Parameter(
                description = "Año de consulta, entre 2000 y el año actual.",
                example = "2026"
            )
            @RequestParam(required = false) Integer anio) {

        return reporteService.obtenerVentasMensuales(
                validarAnio(anio));
    }

    // Obtener las ventas agrupadas por temporada.
    @Operation(
        summary = "Obtener ventas por temporada",
        description = "Agrupa las órdenes y los ingresos del año seleccionado "
                    + "en verano, otoño, invierno y primavera. "
                    + "Si no se indica un año, utiliza el año actual."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Reporte recuperado"),
        @ApiResponse(responseCode = "400", description = "Año inválido"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/ventas-por-temporada")
    public List<VentaTemporadaDTO> obtenerVentasPorTemporada(
            @Parameter(
                description = "Año de consulta, entre 2000 y el año actual.",
                example = "2026"
            )
            @RequestParam(required = false) Integer anio) {

        return reporteService.obtenerVentasPorTemporada(
                validarAnio(anio));
    }

    // Obtener los productos con stock bajo.
    @Operation(
        summary = "Consultar productos con stock bajo",
        description = "Recupera los productos activos cuyo stock "
                    + "es igual o inferior a cinco unidades."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/stock-bajo")
    public List<StockBajoDTO> obtenerProductosStockBajo() {

        return reporteService.obtenerProductosStockBajo();
    }

    // Validar el año solicitado para los reportes.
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