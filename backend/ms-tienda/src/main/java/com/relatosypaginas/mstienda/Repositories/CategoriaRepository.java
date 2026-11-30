package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository
        extends JpaRepository<Categoria, Long> {
}