package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class VentaCategoriaDTO {

    private String categoria;
    private Long unidadesVendidas;
    private BigDecimal ingresos;
}
