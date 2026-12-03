package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class ProductoVendidoDTO {

    private Long productoId;
    private String titulo;
    private Long unidadesVendidas;
    private BigDecimal ingresos;
}
