package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class ProductoResponseDTO {

    private Long id;
    private String titulo;
    private BigDecimal precio;
    private String imagen;
    private String descripcion;
    private Long categoriaId;
    private String categoria;
    private boolean oferta;
    private int descuento;
    private int stock;
    private boolean activo;
    private BigDecimal precioFinal;
}