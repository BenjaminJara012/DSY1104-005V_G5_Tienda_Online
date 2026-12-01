package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.ProductoRequestDTO;
import com.relatosypaginas.mstienda.DTOs.ProductoResponseDTO;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.Categoria;
import com.relatosypaginas.mstienda.Models.Producto;
import com.relatosypaginas.mstienda.Repositories.CategoriaRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;

    // Listar productos disponibles en el catálogo
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listar() {

        return productoRepository.findByActivoTrue()
                .stream()
                .map(this::convertirDTO)
                .toList();
                }

    // Listar todos los productos para administración
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarTodos() {

        return productoRepository.findAll()
                .stream()
                .map(this::convertirDTO)
                .toList();
        }

    // Buscar producto activo por ID
    @Transactional(readOnly = true)
    public ProductoResponseDTO buscarPorId(Long id) {

        Producto producto = productoRepository
                .findByIdAndActivoTrue(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Producto no encontrado: " + id));

        return convertirDTO(producto);
        }

    // Crear un producto
    public ProductoResponseDTO crear(ProductoRequestDTO dto) {

        Producto producto = new Producto();

        aplicarDatos(producto, dto);
        producto.setActivo(true);

        return convertirDTO(productoRepository.save(producto));
        }

    // Actualizar un producto existente
    public ProductoResponseDTO actualizar(
            Long id, ProductoRequestDTO dto) {

        Producto producto = obtenerProducto(id);

        aplicarDatos(producto, dto);

        return convertirDTO(productoRepository.save(producto));
        }

    // Eliminar lógicamente un producto
    public void eliminar(Long id) {

        Producto producto = obtenerProducto(id);

        producto.setActivo(false);

        productoRepository.save(producto);
        }

    // Reactivar un producto desactivado
    public ProductoResponseDTO reactivar(Long id) {

        Producto producto = obtenerProducto(id);

        producto.setActivo(true);

        return convertirDTO(productoRepository.save(producto));
        }

    // Filtrar productos por categoría
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarPorCategoria(Long categoriaId) {

        obtenerCategoria(categoriaId);

        return productoRepository
                .findByCategoria_IdAndActivoTrue(categoriaId)
                .stream()
                .map(this::convertirDTO)
                .toList();
        }

    // Listar productos en oferta
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarOfertas() {

        return productoRepository
                .findByActivoTrueAndOfertaTrueAndDescuentoGreaterThan(0)
                .stream()
                .map(this::convertirDTO)
                .toList();
        }

    // Buscar productos por título
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> buscar(String titulo) {

        return productoRepository
                .findByTituloContainingIgnoreCaseAndActivoTrue(
                        titulo.trim())
                .stream()
                .map(this::convertirDTO)
                .toList();
        }

    // Obtener producto o lanzar excepción
    private Producto obtenerProducto(Long id) {

        return productoRepository.buscarPorIdConBloqueo(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Producto no encontrado: " + id));
        }

    // Obtener categoría o lanzar excepción
    private Categoria obtenerCategoria(Long id) {

        return categoriaRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Categoría no encontrada: " + id));
        }

    // Aplicar los datos recibidos desde el DTO
    private void aplicarDatos(
            Producto producto, ProductoRequestDTO dto) {

        Categoria categoria = obtenerCategoria(dto.getCategoriaId());

        producto.setTitulo(dto.getTitulo().trim());
        producto.setPrecio(dto.getPrecio());
        producto.setImagen(dto.getImagen());
        producto.setDescripcion(dto.getDescripcion());
        producto.setCategoria(categoria);
        producto.setOferta(dto.isOferta());
        producto.setDescuento(
                dto.isOferta() ? dto.getDescuento() : 0);
        producto.setStock(dto.getStock());
        }

    // Calcular el precio final aplicando el descuento
    public BigDecimal calcularPrecioFinal(Producto producto) {

        int descuento = producto.isOferta()
                ? producto.getDescuento()
                : 0;

        return producto.getPrecio()
                .multiply(BigDecimal.valueOf(100 - descuento))
                .divide(
                        BigDecimal.valueOf(100),
                        0,
                        RoundingMode.HALF_UP
                );
        }

    // Convertir entidad a DTO
    private ProductoResponseDTO convertirDTO(Producto producto) {

        return new ProductoResponseDTO(
                producto.getId(),
                producto.getTitulo(),
                producto.getPrecio(),
                producto.getImagen(),
                producto.getDescripcion(),
                producto.getCategoria().getId(),
                producto.getCategoria().getNombre(),
                producto.isOferta(),
                producto.getDescuento(),
                producto.getStock(),
                producto.isActivo(),
                calcularPrecioFinal(producto)
        );
    }
}