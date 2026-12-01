package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.EstadoOrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenRequestDTO;
import com.relatosypaginas.mstienda.DTOs.OrdenResponseDTO;
import com.relatosypaginas.mstienda.Services.OrdenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ordenes")
@RequiredArgsConstructor
public class OrdenController {

    private final OrdenService ordenService;

    // Confirmar una compra
    @PostMapping
    public ResponseEntity<OrdenResponseDTO> confirmarCompra(
            @Valid @RequestBody OrdenRequestDTO dto) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ordenService.confirmarCompra(dto));
    }

    // Listar todas las órdenes
    @GetMapping
    public ResponseEntity<List<OrdenResponseDTO>> listar() {

        return ResponseEntity.ok(ordenService.listar());
    }

    // Buscar una orden mediante su código
    @GetMapping("/{codigo}")
    public ResponseEntity<OrdenResponseDTO> buscarPorCodigo(
            @PathVariable String codigo) {

        return ResponseEntity.ok(
                ordenService.buscarPorCodigo(codigo));
    }

    // Actualizar el estado del pedido
    @PatchMapping("/{codigo}/estado")
    public ResponseEntity<OrdenResponseDTO> actualizarEstado(
            @PathVariable String codigo,
            @Valid @RequestBody EstadoOrdenRequestDTO dto) {

        return ResponseEntity.ok(
                ordenService.actualizarEstado(codigo, dto));
    }
}