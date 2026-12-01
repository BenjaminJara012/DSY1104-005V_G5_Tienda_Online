package com.relatosypaginas.mstienda.DTOs;

import lombok.Getter;
import lombok.AllArgsConstructor;

@Getter
@AllArgsConstructor
public class EnvioResponseDTO {

    private String direccion;
    private String comuna;
    private String region;
}