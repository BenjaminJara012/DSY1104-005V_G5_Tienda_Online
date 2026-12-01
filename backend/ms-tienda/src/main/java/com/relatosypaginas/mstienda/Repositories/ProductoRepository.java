package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Producto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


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
}