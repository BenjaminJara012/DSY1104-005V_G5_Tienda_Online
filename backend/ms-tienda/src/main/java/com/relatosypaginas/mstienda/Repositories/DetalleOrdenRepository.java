package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.DetalleOrden;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DetalleOrdenRepository
        extends JpaRepository<DetalleOrden, Long> {

    // Obtener los productos pertenecientes a una orden
    List<DetalleOrden> findByOrden_Id(Long ordenId);
}