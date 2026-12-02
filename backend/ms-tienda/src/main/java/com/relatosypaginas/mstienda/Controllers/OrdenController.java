package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.EstadoOrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenResponseDTO;
import com.relatosypaginas.mstienda.Services.OrdenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/ordenes")
@RequiredArgsConstructor
public class OrdenController {

    private final OrdenService ordenService;

    // Confirmar una compra asociada al usuario autenticado
    @PostMapping
    public ResponseEntity<OrdenResponseDTO> confirmarCompra(
            @Valid @RequestBody OrdenRequestDTO dto,
            @AuthenticationPrincipal Jwt jwt) {

        Long usuarioId = obtenerUsuarioId(jwt);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ordenService.confirmarCompra(dto, usuarioId));
    }

    // Listar todas las órdenes (ADMIN y VENDEDOR)
    @GetMapping
    public ResponseEntity<List<OrdenResponseDTO>> listar() {

        return ResponseEntity.ok(ordenService.listar());
    }

    // Listar las órdenes del cliente autenticado
    @GetMapping("/mis-ordenes")
    public ResponseEntity<List<OrdenResponseDTO>> listarMisOrdenes(
            @AuthenticationPrincipal Jwt jwt) {

        Long usuarioId = obtenerUsuarioId(jwt);

        return ResponseEntity.ok(
                ordenService.listarPorUsuario(usuarioId));
    }

    // Consultar una orden según el rol del usuario
    @GetMapping("/{codigo}")
    public ResponseEntity<OrdenResponseDTO> buscarPorCodigo(
            @PathVariable String codigo,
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

    // Actualizar el estado del pedido
    @PatchMapping("/{codigo}/estado")
    public ResponseEntity<OrdenResponseDTO> actualizarEstado(
            @PathVariable String codigo,
            @Valid @RequestBody EstadoOrdenRequestDTO dto) {

        return ResponseEntity.ok(
                ordenService.actualizarEstado(codigo, dto));
    }

    // Obtener el identificador desde el JWT validado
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