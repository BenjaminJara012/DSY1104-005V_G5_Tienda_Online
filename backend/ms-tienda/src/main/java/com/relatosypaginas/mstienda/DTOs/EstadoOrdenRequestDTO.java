package com.relatosypaginas.mstienda.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EstadoOrdenRequestDTO {

    @NotBlank(message = "El estado del pedido es obligatorio")
    @Pattern(
        regexp = "pendiente|preparando|enviado|entregado",
        message = "El estado del pedido no es válido"
    )
    private String estadoPedido;
}