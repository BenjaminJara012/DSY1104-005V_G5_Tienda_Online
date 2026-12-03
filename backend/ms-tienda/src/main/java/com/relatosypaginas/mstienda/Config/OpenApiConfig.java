package com.relatosypaginas.mstienda.Config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI tiendaOpenAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("Relatos & Páginas - API Tienda")
                        .version("1.0")
                        .description(
                            "API REST para la gestión de productos, "
                            + "categorías, compras, inventario "
                            + "y reportes de ventas."
                        ))
                .components(new Components()
                        .addSecuritySchemes(
                                "bearerAuth",
                                new SecurityScheme()
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description(
                                            "Token JWT generado por ms-auth."
                                        )
                        ));
    }
}