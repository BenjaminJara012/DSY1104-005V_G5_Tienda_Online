package com.relatosypaginas.mstienda.DTOs;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EnvioRequestDTO {

    @NotBlank(message = "La dirección es obligatoria")
    @Size(max = 250)
    private String direccion;

    @NotBlank(message = "La comuna es obligatoria")
    @Size(max = 100)
    private String comuna;

    @NotBlank(message = "La región es obligatoria")
    @Size(max = 100)
    private String region;
}