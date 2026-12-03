package com.relatosypaginas.mstienda.Controllers;

import com.relatosypaginas.mstienda.DTOs.ProductoRequestDTO;
import com.relatosypaginas.mstienda.DTOs.ProductoResponseDTO;
import com.relatosypaginas.mstienda.Services.ProductoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/productos")
@RequiredArgsConstructor
@Tag(
    name = "Productos",
    description = "Gestión del catálogo de libros e inventario."
)
public class ProductoController {

    private final ProductoService productoService;

    @Operation(
        summary = "Listar productos activos",
        description = "Recupera los productos activos del catálogo público."
    )
    @ApiResponse(responseCode = "200", description = "Consulta exitosa")
    @GetMapping
    public ResponseEntity<List<ProductoResponseDTO>> listar() {

        return ResponseEntity.ok(productoService.listar());
    }

    @Operation(
        summary = "Listar todos los productos",
        description = "Recupera productos activos e inactivos. Requiere rol ADMIN."
    )
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado")
    })
    @GetMapping("/todos")
    public ResponseEntity<List<ProductoResponseDTO>> listarTodos() {

        return ResponseEntity.ok(productoService.listarTodos());
    }

    @Operation(
        summary = "Consultar producto por ID",
        description = "Recupera la información de un producto mediante su identificador."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Producto encontrado"),
        @ApiResponse(responseCode = "404", description = "Producto no encontrado")
    })
    @GetMapping("/{id}")
    public ResponseEntity<ProductoResponseDTO> buscarPorId(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                productoService.buscarPorId(id));
    }

    @Operation(
        summary = "Crear producto",
        description = "Registra un nuevo libro en el catálogo. Requiere rol ADMIN."
    )
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Producto creado"),
        @ApiResponse(responseCode = "400", description = "Datos inválidos"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Categoría no encontrada")
    })
    @PostMapping
    public ResponseEntity<ProductoResponseDTO> crear(
            @Valid @RequestBody ProductoRequestDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productoService.crear(dto));
    }

    @Operation(
        summary = "Actualizar producto",
        description = "Modifica los datos de un producto existente. Requiere rol ADMIN."
    )
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Producto actualizado"),
        @ApiResponse(responseCode = "400", description = "Datos inválidos"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Producto o categoría no encontrados")
    })
    @PutMapping("/{id}")
    public ResponseEntity<ProductoResponseDTO> actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ProductoRequestDTO dto) {

        return ResponseEntity.ok(
                productoService.actualizar(id, dto));
    }

    @Operation(
        summary = "Desactivar producto",
        description = "Realiza una eliminación lógica del producto, "
                    + "conservando su información histórica. Requiere rol ADMIN."
    )
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Producto desactivado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Producto no encontrado")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {

        productoService.eliminar(id);

        return ResponseEntity.noContent().build();
    }

    @Operation(
        summary = "Reactivar producto",
        description = "Permite reincorporar un producto desactivado al catálogo. "
                    + "Requiere rol ADMIN."
    )
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Producto reactivado"),
        @ApiResponse(responseCode = "401", description = "Usuario no autenticado"),
        @ApiResponse(responseCode = "403", description = "Acceso denegado"),
        @ApiResponse(responseCode = "404", description = "Producto no encontrado")
    })
    @PatchMapping("/{id}/reactivar")
    public ResponseEntity<ProductoResponseDTO> reactivar(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                productoService.reactivar(id));
    }

    @Operation(
        summary = "Listar productos por categoría",
        description = "Recupera los productos activos asociados a una categoría."
    )
    @ApiResponse(responseCode = "200", description = "Consulta exitosa")
    @GetMapping("/categoria/{categoriaId}")
    public ResponseEntity<List<ProductoResponseDTO>> listarPorCategoria(
            @PathVariable Long categoriaId) {

        return ResponseEntity.ok(
                productoService.listarPorCategoria(categoriaId));
    }

    @Operation(
        summary = "Listar productos en oferta",
        description = "Recupera los productos activos que poseen ofertas."
    )
    @ApiResponse(responseCode = "200", description = "Consulta exitosa")
    @GetMapping("/ofertas")
    public ResponseEntity<List<ProductoResponseDTO>> listarOfertas() {

        return ResponseEntity.ok(
                productoService.listarOfertas());
    }

    @Operation(
        summary = "Buscar productos por título",
        description = "Busca productos activos mediante coincidencias en su título."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
        @ApiResponse(responseCode = "400", description = "Parámetro de búsqueda inválido o ausente")
    })
    @GetMapping("/buscar")
    public ResponseEntity<List<ProductoResponseDTO>> buscar(
            @RequestParam String titulo) {

        return ResponseEntity.ok(
                productoService.buscar(titulo));
    }
}