package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Producto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.relatosypaginas.mstienda.DTOs.StockBajoDTO;

public interface ProductoRepository
        extends JpaRepository<Producto, Long> {

        // Comprobar productos asociados a una categoría
        boolean existsByCategoria_Id(Long categoriaId);

        // Listar productos activos
        List<Producto> findByActivoTrue();

        // Buscar un producto activo por ID
        Optional<Producto> findByIdAndActivoTrue(Long id);

        // Listar productos activos de una categoría
        List<Producto> findByCategoria_IdAndActivoTrue(Long categoriaId);

        // Listar productos en oferta
        List<Producto> findByActivoTrueAndOfertaTrueAndDescuentoGreaterThan(
                int descuento);

        // Buscar productos activos por título
        List<Producto> findByTituloContainingIgnoreCaseAndActivoTrue(
                String titulo);

        boolean existsByTituloIgnoreCase(String titulo);

        // Bloquear el producto mientras se procesa una compra
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("SELECT p FROM Producto p WHERE p.id = :id")
        Optional<Producto> buscarPorIdConBloqueo(
                @Param("id") Long id);


        // Contar los productos activos del catálogo
        Long countByActivoTrue();

        // Contar los productos activos con stock bajo
        Long countByActivoTrueAndStockLessThanEqual(int limite);

        // Obtener los productos activos próximos a agotarse
        @Query("""
        SELECT new com.relatosypaginas.mstienda.DTOs.StockBajoDTO(
                p.id,
                p.titulo,
                p.categoria.nombre,
                p.stock
        )
        FROM Producto p
        WHERE p.activo = true
        AND p.stock <= :limite
        ORDER BY p.stock ASC, p.id ASC
        """)
        List<StockBajoDTO> obtenerProductosStockBajo(
                @Param("limite") int limite);
}