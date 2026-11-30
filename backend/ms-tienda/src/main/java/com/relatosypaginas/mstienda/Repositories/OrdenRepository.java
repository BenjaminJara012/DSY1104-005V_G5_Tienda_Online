package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Orden;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrdenRepository
        extends JpaRepository<Orden, Long> {
}