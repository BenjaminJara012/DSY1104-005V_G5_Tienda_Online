package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.ProductoRequestDTO;
import com.relatosypaginas.mstienda.DTOs.ProductoResponseDTO;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.Categoria;
import com.relatosypaginas.mstienda.Models.Producto;
import com.relatosypaginas.mstienda.Repositories.CategoriaRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductoServiceTest {

    @Mock
    private ProductoRepository productoRepository;

    @Mock
    private CategoriaRepository categoriaRepository;

    @InjectMocks
    private ProductoService productoService;

    private Categoria categoria;
    private Producto producto;
    private ProductoRequestDTO dto;

    // Preparar datos antes de cada prueba
    @BeforeEach
    void setUp() {

        categoria = new Categoria();
        categoria.setId(1L);
        categoria.setNombre("Fantasía");

        producto = new Producto();
        producto.setId(1L);
        producto.setTitulo("Harry Potter y la Piedra Filosofal");
        producto.setPrecio(BigDecimal.valueOf(16990));
        producto.setImagen("/img/hp1.jpg");
        producto.setDescripcion("Novela de fantasía");
        producto.setCategoria(categoria);
        producto.setOferta(true);
        producto.setDescuento(15);
        producto.setStock(10);
        producto.setActivo(true);

        dto = new ProductoRequestDTO();
        dto.setTitulo(producto.getTitulo());
        dto.setPrecio(producto.getPrecio());
        dto.setImagen(producto.getImagen());
        dto.setDescripcion(producto.getDescripcion());
        dto.setCategoriaId(1L);
        dto.setOferta(true);
        dto.setDescuento(15);
        dto.setStock(10);
    }

    // Verificar listado de productos activos
    @Test
    void listarProductosActivos() {

        when(productoRepository.findByActivoTrue())
                .thenReturn(List.of(producto));

        List<ProductoResponseDTO> resultado =
                productoService.listar();

        assertEquals(1, resultado.size());
        assertEquals(producto.getTitulo(),
                resultado.get(0).getTitulo());

        assertTrue(resultado.get(0).isActivo());

        verify(productoRepository).findByActivoTrue();
    }

    // Verificar creación de producto
    @Test
    void crearProducto() {

        when(categoriaRepository.findById(1L))
                .thenReturn(Optional.of(categoria));

        when(productoRepository.save(any(Producto.class)))
                .thenAnswer(invocation -> {
                    Producto guardado = invocation.getArgument(0);
                    guardado.setId(1L);
                    return guardado;
                });

        ProductoResponseDTO resultado =
                productoService.crear(dto);

        assertEquals(1L, resultado.getId());
        assertEquals(10, resultado.getStock());
        assertEquals("Fantasía", resultado.getCategoria());
        assertTrue(resultado.isActivo());

        verify(productoRepository).save(any(Producto.class));
    }

    // Verificar búsqueda de producto inexistente
    @Test
    void buscarProductoInexistente() {

        when(productoRepository.findByIdAndActivoTrue(999L))
                .thenReturn(Optional.empty());

        assertThrows(
                RecursoNoEncontradoException.class,
                () -> productoService.buscarPorId(999L)
        );
    }

    // Verificar actualización de precio, stock y descuento
    @Test
    void actualizarProducto() {

        dto.setPrecio(BigDecimal.valueOf(18000));
        dto.setStock(15);
        dto.setDescuento(20);

        when(productoRepository.buscarPorIdConBloqueo(1L))
                .thenReturn(Optional.of(producto));

        when(categoriaRepository.findById(1L))
                .thenReturn(Optional.of(categoria));

        when(productoRepository.save(any(Producto.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProductoResponseDTO resultado =
                productoService.actualizar(1L, dto);

        assertEquals(BigDecimal.valueOf(18000),
                resultado.getPrecio());

        assertEquals(15, resultado.getStock());
        assertEquals(20, resultado.getDescuento());

        assertEquals(BigDecimal.valueOf(14400),
                resultado.getPrecioFinal());
    }

    // Verificar eliminación lógica
    @Test
    void eliminarProductoLogicamente() {

        when(productoRepository.buscarPorIdConBloqueo(1L))
                .thenReturn(Optional.of(producto));

        productoService.eliminar(1L);

        assertFalse(producto.isActivo());

        verify(productoRepository).save(producto);

        verify(productoRepository, never())
                .delete(any(Producto.class));
    }

    // Verificar reactivación de producto
    @Test
    void reactivarProducto() {

        producto.setActivo(false);

        when(productoRepository.buscarPorIdConBloqueo(1L))
                .thenReturn(Optional.of(producto));

        when(productoRepository.save(any(Producto.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProductoResponseDTO resultado =
                productoService.reactivar(1L);

        assertTrue(resultado.isActivo());

        verify(productoRepository).save(producto);
    }

    // Verificar cálculo de precio con descuento
    @Test
    void calcularPrecioConDescuento() {

        BigDecimal resultado =
                productoService.calcularPrecioFinal(producto);

        assertEquals(BigDecimal.valueOf(14442), resultado);
    }

    // Verificar cálculo de precio sin oferta
    @Test
    void calcularPrecioSinDescuento() {

        producto.setOferta(false);

        BigDecimal resultado =
                productoService.calcularPrecioFinal(producto);

        assertEquals(BigDecimal.valueOf(16990), resultado);
    }
}