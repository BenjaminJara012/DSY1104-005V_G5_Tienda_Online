package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.CategoriaRequestDTO;
import com.relatosypaginas.mstienda.DTOs.CategoriaResponseDTO;
import com.relatosypaginas.mstienda.Exceptions.ConflictoException;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.Categoria;
import com.relatosypaginas.mstienda.Repositories.CategoriaRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoriaServiceTest {

    @Mock
    private CategoriaRepository categoriaRepository;

    @Mock
    private ProductoRepository productoRepository;

    @InjectMocks
    private CategoriaService categoriaService;

    private Categoria categoria;
    private CategoriaRequestDTO dto;

    // Preparar datos antes de cada prueba
    @BeforeEach
    void setUp() {

        categoria = new Categoria();
        categoria.setId(1L);
        categoria.setNombre("Fantasía");
        categoria.setDescripcion("Libros de fantasía");

        dto = new CategoriaRequestDTO();
        dto.setNombre("Fantasía");
        dto.setDescripcion("Libros de fantasía");
    }

    // Verificar listado de categorías
    @Test
    void listarCategorias() {

        when(categoriaRepository.findAll())
                .thenReturn(List.of(categoria));

        List<CategoriaResponseDTO> resultado =
                categoriaService.listar();

        assertEquals(1, resultado.size());
        assertEquals("Fantasía", resultado.get(0).getNombre());

        verify(categoriaRepository).findAll();
    }

    // Verificar creación de categoría
    @Test
    void crearCategoria() {

        when(categoriaRepository.existsByNombreIgnoreCase("Fantasía"))
                .thenReturn(false);

        when(categoriaRepository.save(any(Categoria.class)))
                .thenAnswer(invocation -> {
                    Categoria guardada = invocation.getArgument(0);
                    guardada.setId(1L);
                    return guardada;
                });

        CategoriaResponseDTO resultado =
                categoriaService.crear(dto);

        assertEquals(1L, resultado.getId());
        assertEquals("Fantasía", resultado.getNombre());

        verify(categoriaRepository).save(any(Categoria.class));
    }

    // Impedir categorías duplicadas
    @Test
    void rechazarCategoriaDuplicada() {

        when(categoriaRepository.existsByNombreIgnoreCase("Fantasía"))
                .thenReturn(true);

        assertThrows(
                ConflictoException.class,
                () -> categoriaService.crear(dto)
        );

        verify(categoriaRepository, never())
                .save(any(Categoria.class));
    }

    // Verificar búsqueda de categoría inexistente
    @Test
    void buscarCategoriaInexistente() {

        when(categoriaRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertThrows(
                RecursoNoEncontradoException.class,
                () -> categoriaService.buscarPorId(999L)
        );
    }

    // Verificar actualización de categoría
    @Test
    void actualizarCategoria() {

        dto.setNombre("Fantasía épica");
        dto.setDescripcion("Nueva descripción");

        when(categoriaRepository.findById(1L))
                .thenReturn(Optional.of(categoria));

        when(categoriaRepository
                .existsByNombreIgnoreCaseAndIdNot("Fantasía épica", 1L))
                .thenReturn(false);

        when(categoriaRepository.save(any(Categoria.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CategoriaResponseDTO resultado =
                categoriaService.actualizar(1L, dto);

        assertEquals("Fantasía épica", resultado.getNombre());
        assertEquals("Nueva descripción", resultado.getDescripcion());

        verify(categoriaRepository).save(categoria);
    }

    // Verificar eliminación de categoría sin productos
    @Test
    void eliminarCategoria() {

        when(categoriaRepository.findById(1L))
                .thenReturn(Optional.of(categoria));

        when(productoRepository.existsByCategoria_Id(1L))
                .thenReturn(false);

        categoriaService.eliminar(1L);

        verify(categoriaRepository).delete(categoria);
    }

    // Proteger categorías con productos asociados
    @Test
    void impedirEliminacionCategoriaConProductos() {

        when(categoriaRepository.findById(1L))
                .thenReturn(Optional.of(categoria));

        when(productoRepository.existsByCategoria_Id(1L))
                .thenReturn(true);

        assertThrows(
                ConflictoException.class,
                () -> categoriaService.eliminar(1L)
        );

        verify(categoriaRepository, never())
                .delete(any(Categoria.class));
    }
}