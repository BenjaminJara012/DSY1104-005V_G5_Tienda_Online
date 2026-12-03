package com.relatosypaginas.mstienda.Repositories;

import com.relatosypaginas.mstienda.Models.DetalleOrden;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

import com.relatosypaginas.mstienda.DTOs.ProductoVendidoDTO;
import com.relatosypaginas.mstienda.DTOs.VentaCategoriaDTO;
import org.springframework.data.jpa.repository.Query;


public interface DetalleOrdenRepository
        extends JpaRepository<DetalleOrden, Long> {

    // Obtener los productos pertenecientes a una orden
    List<DetalleOrden> findByOrden_Id(Long ordenId);

    // Obtener la cantidad total de unidades vendidas
    @Query("""
        SELECT COALESCE(SUM(d.cantidad), 0)
        FROM DetalleOrden d
        WHERE d.orden.estadoPago = 'aprobado'
        """)
    Long obtenerUnidadesVendidas();

    // Obtener el ranking de productos más vendidos
    @Query("""
        SELECT new com.relatosypaginas.mstienda.DTOs.ProductoVendidoDTO(
            d.producto.id,
            d.producto.titulo,
            SUM(d.cantidad),
            SUM(d.subtotal)
        )
        FROM DetalleOrden d
        WHERE d.orden.estadoPago = 'aprobado'
        GROUP BY d.producto.id, d.producto.titulo
        ORDER BY SUM(d.cantidad) DESC, d.producto.id ASC
        """)
    List<ProductoVendidoDTO> obtenerProductosMasVendidos();

    // Obtener las ventas agrupadas por categoría
    @Query("""
        SELECT new com.relatosypaginas.mstienda.DTOs.VentaCategoriaDTO(
            d.producto.categoria.nombre,
            SUM(d.cantidad),
            SUM(d.subtotal)
        )
        FROM DetalleOrden d
        WHERE d.orden.estadoPago = 'aprobado'
        GROUP BY d.producto.categoria.nombre
        ORDER BY SUM(d.subtotal) DESC
        """)
    List<VentaCategoriaDTO> obtenerVentasPorCategoria();
}