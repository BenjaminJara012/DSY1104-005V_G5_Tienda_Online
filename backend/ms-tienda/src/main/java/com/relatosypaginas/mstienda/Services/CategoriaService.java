package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.CategoriaRequestDTO;
import com.relatosypaginas.mstienda.DTOs.CategoriaResponseDTO;
import com.relatosypaginas.mstienda.Exceptions.ConflictoException;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.Categoria;
import com.relatosypaginas.mstienda.Repositories.CategoriaRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;
    private final ProductoRepository productoRepository;

    // Listar todas las categorías
    @Transactional(readOnly = true)
    public List<CategoriaResponseDTO> listar() {

        return categoriaRepository.findAll()
                .stream()
                .map(this::convertirDTO)
                .toList();
    }

    // Buscar una categoría por su ID
    @Transactional(readOnly = true)
    public CategoriaResponseDTO buscarPorId(Long id) {

        return convertirDTO(obtenerCategoria(id));
    }

    // Crear una nueva categoría
    public CategoriaResponseDTO crear(CategoriaRequestDTO dto) {

        String nombre = dto.getNombre().trim();

        if (categoriaRepository.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException(
                    "Ya existe una categoría con ese nombre");
        }

        Categoria categoria = new Categoria();

        categoria.setNombre(nombre);
        categoria.setDescripcion(dto.getDescripcion());

        return convertirDTO(categoriaRepository.save(categoria));
    }

    // Actualizar una categoría existente
    public CategoriaResponseDTO actualizar(
            Long id, CategoriaRequestDTO dto) {

        Categoria categoria = obtenerCategoria(id);

        String nombre = dto.getNombre().trim();

        if (categoriaRepository
                .existsByNombreIgnoreCaseAndIdNot(nombre, id)) {

            throw new ConflictoException(
                    "Ya existe una categoría con ese nombre");
        }

        categoria.setNombre(nombre);
        categoria.setDescripcion(dto.getDescripcion());

        return convertirDTO(categoriaRepository.save(categoria));
    }

    // Eliminar una categoría sin productos asociados
    public void eliminar(Long id) {

        Categoria categoria = obtenerCategoria(id);

        if (productoRepository.existsByCategoria_Id(id)) {
            throw new ConflictoException(
                    "No se puede eliminar una categoría con productos asociados");
        }

        categoriaRepository.delete(categoria);
    }

    // Obtener entidad o lanzar excepción
    private Categoria obtenerCategoria(Long id) {

        return categoriaRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Categoría no encontrada: " + id));
    }

    // Convertir entidad a DTO de respuesta
    private CategoriaResponseDTO convertirDTO(Categoria categoria) {

        return new CategoriaResponseDTO(
                categoria.getId(),
                categoria.getNombre(),
                categoria.getDescripcion()
        );
    }
}