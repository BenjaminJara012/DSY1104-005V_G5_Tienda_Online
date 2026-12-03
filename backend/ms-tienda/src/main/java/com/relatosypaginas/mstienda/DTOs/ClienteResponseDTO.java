package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

@Getter
@AllArgsConstructor
public class ClienteResponseDTO {

    private String nombre;
    private String email;
    private String telefono;
}