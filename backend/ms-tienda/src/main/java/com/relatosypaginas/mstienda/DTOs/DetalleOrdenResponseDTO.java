package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class DetalleOrdenResponseDTO {

    private Long id;
    private String titulo;
    private BigDecimal precioOriginal;
    private BigDecimal precio;
    private int cantidad;
    private BigDecimal subtotal;
}