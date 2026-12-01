package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

@Getter
@AllArgsConstructor
public class StockBajoDTO {

    private Long productoId;
    private String titulo;
    private String categoria;
    private Integer stock;
}
