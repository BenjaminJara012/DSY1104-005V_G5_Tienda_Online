package com.relatosypaginas.mstienda.DTOs;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class ProductoRequestDTO {

    @NotBlank(message = "El título es obligatorio")
    @Size(max = 200)
    private String titulo;

    @NotNull(message = "El precio es obligatorio")
    @DecimalMin(value = "1", message = "El precio debe ser mayor a cero")
    @Digits(integer = 12, fraction = 0)
    private BigDecimal precio;

    @NotBlank(message = "La imagen es obligatoria")
    @Size(max = 500)
    private String imagen;

    @NotBlank(message = "La descripción es obligatoria")
    @Size(max = 2000)
    private String descripcion;

    @NotNull(message = "La categoría es obligatoria")
    @Positive
    private Long categoriaId;

    private boolean oferta = false;

    @Min(value = 0, message = "El descuento no puede ser negativo")
    @Max(value = 100, message = "El descuento no puede superar el 100%")
    private int descuento = 0;

    @NotNull(message = "El stock es obligatorio")
    @Min(value = 0, message = "El stock no puede ser negativo")
    private Integer stock;
}