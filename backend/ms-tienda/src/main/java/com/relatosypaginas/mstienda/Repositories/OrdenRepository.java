package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Orden;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrdenRepository
        extends JpaRepository<Orden, Long> {

    // Buscar una orden mediante su código público
    Optional<Orden> findByCodigo(String codigo);

    // Listar órdenes desde la más reciente
    List<Orden> findAllByOrderByFechaDesc();

    // Consultar órdenes pertenecientes a un usuario
    List<Orden> findByUsuarioIdOrderByFechaDesc(Long usuarioId);

    // Bloquear la orden durante una actualización de estado
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Orden o WHERE o.codigo = :codigo")
    Optional<Orden> buscarPorCodigoConBloqueo(
            @Param("codigo") String codigo);
}