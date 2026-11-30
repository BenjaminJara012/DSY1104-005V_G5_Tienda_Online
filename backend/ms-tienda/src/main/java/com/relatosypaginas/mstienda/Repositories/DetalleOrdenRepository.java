package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.DetalleOrden;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DetalleOrdenRepository
        extends JpaRepository<DetalleOrden, Long> {
}