package com.relatosypaginas.mstienda.DTOs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class OrdenRequestDTO {

    @Valid
    @NotNull(message = "Los datos del cliente son obligatorios")
    private ClienteRequestDTO cliente;

    @Valid
    @NotNull(message = "Los datos de envío son obligatorios")
    private EnvioRequestDTO envio;

    @NotEmpty(message = "El carrito no puede estar vacío")
    private List<@NotNull @Valid DetalleOrdenRequestDTO> productos;
}