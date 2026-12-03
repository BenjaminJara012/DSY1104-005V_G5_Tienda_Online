package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.EstadoOrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenResponseDTO;
import com.relatosypaginas.mstienda.Services.OrdenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ordenes")
@RequiredArgsConstructor
@Tag(
    name = "Órdenes",
    description = "Registro de compras, historial y gestión de pedidos."
)
@SecurityRequirement(name = "bearerAuth")
public class OrdenController {

    private final OrdenService ordenService;

    // Confirmar una compra asociada al usuario autenticado.
    @Operation(
        summary = "Confirmar compra",
        description = "Registra una compra asociada al cliente autenticado, "
                    + "valida la disponibilidad de productos, calcula el total "
                    + "y actualiza el inventario mediante una transacción. "
                    + "Requiere rol CLIENTE."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Compra registrada correctamente"),
        @ApiResponse(responseCode = "400", description = "Datos de compra inválidos"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Producto no encontrado"),
        @ApiResponse(responseCode = "409", description = "Conflicto de stock o disponibilidad")
    })
    @PostMapping
    public ResponseEntity<OrdenResponseDTO> confirmarCompra(
            @Valid @RequestBody OrdenRequestDTO dto,
            @Parameter(hidden = true)
            @AuthenticationPrincipal Jwt jwt) {

        Long usuarioId = obtenerUsuarioId(jwt);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ordenService.confirmarCompra(dto, usuarioId));
    }

    // Listar todas las órdenes (ADMIN y VENDEDOR).
    @Operation(
        summary = "Listar todas las órdenes",
        description = "Recupera todas las órdenes registradas en el sistema. "
                    + "Requiere rol ADMIN o VENDEDOR."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping
    public ResponseEntity<List<OrdenResponseDTO>> listar() {

        return ResponseEntity.ok(ordenService.listar());
    }

    // Listar las órdenes del cliente autenticado.
    @Operation(
        summary = "Consultar historial personal de compras",
        description = "Recupera únicamente las órdenes asociadas al cliente "
                    + "autenticado. Requiere rol CLIENTE."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Historial recuperado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/mis-ordenes")
    public ResponseEntity<List<OrdenResponseDTO>> listarMisOrdenes(
            @Parameter(hidden = true)
            @AuthenticationPrincipal Jwt jwt) {

        Long usuarioId = obtenerUsuarioId(jwt);

        return ResponseEntity.ok(
                ordenService.listarPorUsuario(usuarioId));
    }

    // Consultar una orden según el rol del usuario.
    @Operation(
        summary = "Consultar detalle de una orden",
        description = "Recupera una orden mediante su código. "
                    + "ADMIN y VENDEDOR pueden consultar todas las órdenes. "
                    + "CLIENTE solo puede consultar sus propias compras."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Orden encontrada"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Orden no encontrada o no asociada al cliente")
    })
    @GetMapping("/{codigo}")
    public ResponseEntity<OrdenResponseDTO> buscarPorCodigo(
            @PathVariable String codigo,
            @Parameter(hidden = true)
            @AuthenticationPrincipal Jwt jwt) {

        String rol = jwt.getClaimAsString("rol");

        if ("CLIENTE".equals(rol)) {

            Long usuarioId = obtenerUsuarioId(jwt);

            return ResponseEntity.ok(
                    ordenService.buscarPorCodigoYUsuario(
                            codigo, usuarioId));
        }

        if ("ADMIN".equals(rol) || "VENDEDOR".equals(rol)) {

            return ResponseEntity.ok(
                    ordenService.buscarPorCodigo(codigo));
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Rol no autorizado");
    }

    // Actualizar el estado del pedido.
    @Operation(
        summary = "Actualizar estado de una orden",
        description = "Permite actualizar el estado de un pedido "
                + "respetando las transiciones permitidas. "
                + "Operación exclusiva del rol ADMIN."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Estado actualizado"),
        @ApiResponse(responseCode = "400", description = "Estado inválido"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Orden no encontrada"),
        @ApiResponse(responseCode = "409", description = "Transición de estado no permitida")
    })
    @PatchMapping("/{codigo}/estado")
    public ResponseEntity<OrdenResponseDTO> actualizarEstado(
            @PathVariable String codigo,
            @Valid @RequestBody EstadoOrdenRequestDTO dto) {

        return ResponseEntity.ok(
                ordenService.actualizarEstado(codigo, dto));
    }

    // Obtener el identificador desde el JWT validado.
    private Long obtenerUsuarioId(Jwt jwt) {

        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Usuario no autenticado");
        }

        Object id = jwt.getClaims().get("id");

        if (!(id instanceof Integer || id instanceof Long)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Identificador de usuario inválido");
        }

        Long usuarioId = ((Number) id).longValue();

        if (usuarioId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Identificador de usuario inválido");
        }

        return usuarioId;
    }
}