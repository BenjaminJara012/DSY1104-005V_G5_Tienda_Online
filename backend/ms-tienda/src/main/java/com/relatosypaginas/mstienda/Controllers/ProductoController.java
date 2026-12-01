package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.ProductoRequestDTO;
import com.relatosypaginas.mstienda.DTOs.ProductoResponseDTO;
import com.relatosypaginas.mstienda.Services.ProductoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/productos")
@RequiredArgsConstructor
public class ProductoController {

    private final ProductoService productoService;

    @GetMapping
    public ResponseEntity<List<ProductoResponseDTO>> listar() {

        return ResponseEntity.ok(productoService.listar());
    }

    @GetMapping("/todos")
    public ResponseEntity<List<ProductoResponseDTO>> listarTodos() {

        return ResponseEntity.ok(productoService.listarTodos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductoResponseDTO> buscarPorId(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                productoService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<ProductoResponseDTO> crear(
            @Valid @RequestBody ProductoRequestDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productoService.crear(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductoResponseDTO> actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ProductoRequestDTO dto) {

        return ResponseEntity.ok(
                productoService.actualizar(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {

        productoService.eliminar(id);

        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/reactivar")
    public ResponseEntity<ProductoResponseDTO> reactivar(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                productoService.reactivar(id));
    }

    @GetMapping("/categoria/{categoriaId}")
    public ResponseEntity<List<ProductoResponseDTO>> listarPorCategoria(
            @PathVariable Long categoriaId) {

        return ResponseEntity.ok(
                productoService.listarPorCategoria(categoriaId));
    }

    @GetMapping("/ofertas")
    public ResponseEntity<List<ProductoResponseDTO>> listarOfertas() {

        return ResponseEntity.ok(
                productoService.listarOfertas());
    }

    @GetMapping("/buscar")
    public ResponseEntity<List<ProductoResponseDTO>> buscar(
            @RequestParam String titulo) {

        return ResponseEntity.ok(
                productoService.buscar(titulo));
    }
}