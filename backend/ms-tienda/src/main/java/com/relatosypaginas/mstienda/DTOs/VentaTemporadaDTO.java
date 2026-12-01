package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class VentaTemporadaDTO {

    private String temporada;
    private Long totalOrdenes;
    private BigDecimal ingresos;
}
