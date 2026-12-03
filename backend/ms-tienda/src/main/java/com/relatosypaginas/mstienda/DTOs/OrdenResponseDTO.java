package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Getter
@AllArgsConstructor
public class OrdenResponseDTO {

    private String id;
    private Instant fecha;
    private ClienteResponseDTO cliente;
    private EnvioResponseDTO envio;
    private List<DetalleOrdenResponseDTO> productos;
    private BigDecimal total;
    private String metodoPago;
    private String estadoPago;
    private String estadoPedido;
}