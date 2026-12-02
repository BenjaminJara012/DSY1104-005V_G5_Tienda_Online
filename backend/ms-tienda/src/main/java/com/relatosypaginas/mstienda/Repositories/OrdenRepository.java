package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Orden;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;

public interface OrdenRepository
        extends JpaRepository<Orden, Long> {

        // Buscar una orden mediante su código público
        Optional<Orden> findByCodigo(String codigo);

        // Buscar una orden que pertenezca al usuario autenticado
        Optional<Orden> findByCodigoAndUsuarioId(
                String codigo, Long usuarioId);

        // Listar órdenes desde la más reciente
        List<Orden> findAllByOrderByFechaDesc();

        // Consultar órdenes pertenecientes a un usuario
        List<Orden> findByUsuarioIdOrderByFechaDesc(Long usuarioId);

        // Bloquear la orden durante una actualización de estado
        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("SELECT o FROM Orden o WHERE o.codigo = :codigo")
        Optional<Orden> buscarPorCodigoConBloqueo(
                @Param("codigo") String codigo);

                // Obtener los ingresos totales de las órdenes aprobadas
        @Query("""
                SELECT COALESCE(SUM(o.total), 0)
                FROM Orden o
                WHERE o.estadoPago = 'aprobado'
                """)
        BigDecimal obtenerIngresosTotales();

        // Contar las órdenes con pago aprobado
        @Query("""
                SELECT COUNT(o)
                FROM Orden o
                WHERE o.estadoPago = 'aprobado'
                """)
        Long contarOrdenesAprobadas();

        // Obtener las órdenes aprobadas dentro de un período
        @Query("""
                SELECT o
                FROM Orden o
                WHERE o.estadoPago = 'aprobado'
                AND o.fecha >= :inicio
                AND o.fecha < :fin
                ORDER BY o.fecha ASC
        """)
        List<Orden> obtenerOrdenesPorPeriodo(
                @Param("inicio") Instant inicio,
                @Param("fin") Instant fin);
}