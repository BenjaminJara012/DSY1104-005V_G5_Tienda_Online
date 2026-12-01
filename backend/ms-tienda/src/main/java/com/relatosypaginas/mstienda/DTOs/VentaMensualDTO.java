package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class VentaMensualDTO {

    private Integer anio;
    private Integer mes;
    private Long totalOrdenes;
    private BigDecimal ingresos;
}
