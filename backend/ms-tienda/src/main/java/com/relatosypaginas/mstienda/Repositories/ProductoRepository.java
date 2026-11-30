package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Producto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoRepository
        extends JpaRepository<Producto, Long> {
}