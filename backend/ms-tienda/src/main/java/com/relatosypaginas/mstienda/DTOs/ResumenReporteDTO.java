package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class ResumenReporteDTO {

    private BigDecimal ingresosTotales;
    private Long totalOrdenes;
    private Long unidadesVendidas;
    private Long productosActivos;
    private Long productosStockBajo;
}
