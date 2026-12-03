package com.relatosypaginas.mstienda.Config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.util.List;

@Configuration
public class SecurityConfig {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.issuer}")
    private String jwtIssuer;

    // Decodifica la clave compartida con ms-auth.
    @Bean
    public SecretKey secretKey() {

        byte[] bytes = Base64.getDecoder().decode(jwtSecret);

        if (bytes.length < 32) {
            throw new IllegalArgumentException(
                    "La clave JWT debe tener al menos 256 bits"
            );
        }

        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    // Valida la firma, el emisor y la vigencia del JWT.
    @Bean
    public JwtDecoder jwtDecoder(SecretKey secretKey) {

        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(secretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        decoder.setJwtValidator(
                JwtValidators.createDefaultWithIssuer(jwtIssuer)
        );

        return decoder;
    }

    // Convierte el claim rol en una autoridad de Spring Security.
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            String rol = jwt.getClaimAsString("rol");

            if (rol == null ||
                    !List.of("ADMIN", "VENDEDOR", "CLIENTE").contains(rol)) {
                return List.of();
            }

            return List.of(
                    new SimpleGrantedAuthority("ROLE_" + rol)
            );
        });

        return converter;
    }

    // Define las restricciones de acceso de la API REST.
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
                .csrf(AbstractHttpConfigurer::disable)

                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource()
                ))

                .sessionManagement(session -> session
                        .sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth
                        // Documentación Swagger y OpenAPI.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/v3/api-docs",
                                "/v3/api-docs/**"
                        ).permitAll()

                        // Listado administrativo de productos activos e inactivos.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/productos/todos"
                        ).hasRole("ADMIN")

                        // Catálogo público.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/productos",
                                "/api/v1/productos/**",
                                "/api/v1/categorias",
                                "/api/v1/categorias/**"
                        ).permitAll()

                        // Administración de productos y categorías.
                        .requestMatchers(
                                "/api/v1/productos",
                                "/api/v1/productos/**",
                                "/api/v1/categorias",
                                "/api/v1/categorias/**"
                        ).hasRole("ADMIN")

                        // Reportes administrativos.
                        .requestMatchers(
                                "/api/v1/reportes/**"
                        ).hasRole("ADMIN")

                        // Registro de compras.
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/v1/ordenes"
                        ).hasRole("CLIENTE")

                        // Listado general de órdenes.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/ordenes"
                        ).hasAnyRole("ADMIN", "VENDEDOR")

                        // Solo el administrador puede actualizar estados de pedidos.
                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/v1/ordenes/*/estado"
                        ).hasRole("ADMIN")

                        // Historial de compras del cliente autenticado.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/ordenes/mis-ordenes"
                        ).hasRole("CLIENTE")

                        // Consulta individual con validación de propiedad.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/ordenes/*"
                        ).hasAnyRole("ADMIN", "VENDEDOR", "CLIENTE")

                        // Deniega cualquier ruta no autorizada.
                        .anyRequest().denyAll()
                )

                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(
                                jwtAuthenticationConverter()
                        ))
                );

        return http.build();
        }

    // Permite las solicitudes provenientes del frontend React.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:4173"
        ));

        config.setAllowedMethods(List.of(
                "GET",
                "POST",
                "PUT",
                "DELETE",
                "PATCH",
                "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Accept"
        ));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return source;
    }

}