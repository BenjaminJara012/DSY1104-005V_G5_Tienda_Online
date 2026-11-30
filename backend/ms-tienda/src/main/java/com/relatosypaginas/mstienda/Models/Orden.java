package com.relatosypaginas.mstienda.Models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "ordenes")
@Getter
@Setter
@NoArgsConstructor
public class Orden {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String codigo;

    // Identificador del usuario perteneciente a ms-auth
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(nullable = false)
    private Instant fecha;

    // Datos del cliente
    @Column(nullable = false, length = 150)
    private String nombreCliente;

    @Column(nullable = false, length = 150)
    private String emailCliente;

    @Column(nullable = false, length = 30)
    private String telefonoCliente;

    // Datos de envío
    @Column(nullable = false, length = 250)
    private String direccion;

    @Column(nullable = false, length = 100)
    private String comuna;

    @Column(nullable = false, length = 100)
    private String region;

    @Column(nullable = false, precision = 15, scale = 0)
    private BigDecimal total;

    @Column(nullable = false, length = 30)
    private String metodoPago = "simulado";

    @Column(nullable = false, length = 30)
    private String estadoPago = "aprobado";

    @Column(nullable = false, length = 30)
    private String estadoPedido = "pendiente";
}