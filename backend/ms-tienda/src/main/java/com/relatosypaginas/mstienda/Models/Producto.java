package com.relatosypaginas.mstienda.Models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "productos")
@Getter
@Setter
@NoArgsConstructor
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String titulo;

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal precio;

    @Column(nullable = false, length = 500)
    private String imagen;

    @Column(nullable = false, length = 2000)
    private String descripcion;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false)
    private boolean oferta = false;

    @Column(nullable = false)
    private int descuento = 0;

    @Column(nullable = false)
    private int stock = 0;

    @Column(nullable = false)
    private boolean activo = true;
}