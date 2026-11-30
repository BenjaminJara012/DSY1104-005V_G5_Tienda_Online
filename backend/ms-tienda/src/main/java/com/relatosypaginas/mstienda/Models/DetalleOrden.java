package com.relatosypaginas.mstienda.Models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "detalle_orden")
@Getter
@Setter
@NoArgsConstructor
public class DetalleOrden {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Orden a la que pertenece el detalle
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "orden_id", nullable = false)
    private Orden orden;

    // Producto adquirido
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    // Información histórica del producto
    @Column(nullable = false, length = 200)
    private String tituloProducto;

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal precioOriginal;

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal precioUnitario;

    @Column(nullable = false)
    private int cantidad;

    @Column(nullable = false, precision = 15, scale = 0)
    private BigDecimal subtotal;
}