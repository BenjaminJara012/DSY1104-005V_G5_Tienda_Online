package com.relatosypaginas.mstienda.Config;

import com.relatosypaginas.mstienda.Models.Categoria;
import com.relatosypaginas.mstienda.Models.Producto;
import com.relatosypaginas.mstienda.Repositories.CategoriaRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "tienda.catalogo.inicializar",
        havingValue = "true"
)
public class CatalogoInicial implements CommandLineRunner {

    private final CategoriaRepository categoriaRepository;
    private final ProductoRepository productoRepository;

    @Override
    @Transactional
    public void run(String... args) {

        // Crear las categorías iniciales
        Categoria fantasia = obtenerOCrearCategoria(
                "Fantasía",
                "Libros de fantasía y aventuras");

        Categoria romance = obtenerOCrearCategoria(
                "Romance",
                "Novelas románticas");

        Categoria terror = obtenerOCrearCategoria(
                "Terror",
                "Novelas de terror y suspenso");

        // Cargar los libros de fantasía
        crearProducto(
                "Harry Potter y la Piedra Filosofal",
                16990,
                "/img/hp1.jpg",
                "Novela de fantasía y aventuras escrita por J. K. Rowling que narra los inicios de un niño huérfano en el mundo de la magia.",
                fantasia, true, 15
        );

        crearProducto(
                "Harry Potter y la Cámara Secreta",
                17500,
                "/img/hp2.jpg",
                "Segunda parte de la historia de Harry Potter escrito por J. K. Rowling.",
                fantasia, false, 0
        );

        crearProducto(
                "Harry Potter y el Prisionero de Azkaban",
                18990,
                "/img/hp3.jpg",
                "Tercera entrega de la saga creada por J. K. Rowling, donde Harry cumple 13 años y enfrenta el regreso a Hogwarts en medio de una gran amenaza.",
                fantasia, true, 10
        );

        // Cargar los libros de romance
        crearProducto(
                "El Duque y Yo (Bridgerton 1)",
                14390,
                "/img/bridgerton1.jpg",
                "Historia ambientada en la época de la Regencia en Londres y combina romance, humor y los enredos de la alta sociedad.",
                romance, false, 0
        );

        crearProducto(
                "El Vizconde que me Amó (Bridgerton 2)",
                15990,
                "/img/bridgerton2.jpg",
                "Segundo libro de la exitosa serie romántica histórica Los Bridgerton, escrita por Julia Quinn, donde Anthony Bridgerton decide buscar una esposa para cumplir con sus deberes nobiliarios.",
                romance, true, 20
        );

        crearProducto(
                "Te Doy mi Corazón (Bridgerton 3)",
                15990,
                "/img/bridgerton3.jpg",
                "Es el tercer libro de la famosa saga Los Bridgerton, y cuenta una romántica historia inspirada en el cuento de la Cenicienta.",
                romance, false, 0
        );

        crearProducto(
                "Seduciendo a Mr. Bridgerton (Bridgerton 4)",
                16500,
                "/img/bridgerton4.jpg",
                "Cuarto libro de la exitosa serie romántica Bridgerton escrita por Julia Quinn.",
                romance, false, 0
        );

        // Cargar los libros de terror
        crearProducto(
                "El Resplandor",
                13290,
                "/img/king1.jpg",
                "Novela de terror psicológico escrita por Stephen King.",
                terror, true, 15
        );

        crearProducto(
                "It (Eso)",
                22990,
                "/img/king2.jpg",
                "Novela de terror y horror sobrenatural escrita por Stephen King.",
                terror, false, 0
        );

        crearProducto(
                "Carrie",
                11690,
                "/img/king3.jpg",
                "Un clásico del género de terror escrito por Stephen King, que narra la adolescencia de una joven marginada con poderes telequinéticos.",
                terror, true, 10
        );

        System.out.println("Catálogo inicial verificado correctamente.");
    }

    // Obtener una categoría existente o crearla
    private Categoria obtenerOCrearCategoria(
            String nombre, String descripcion) {

        return categoriaRepository.findByNombreIgnoreCase(nombre)
                .orElseGet(() -> {

                    Categoria categoria = new Categoria();

                    categoria.setNombre(nombre);
                    categoria.setDescripcion(descripcion);

                    return categoriaRepository.save(categoria);
                });
    }

    // Registrar un libro solamente si no existe
    private void crearProducto(
            String titulo,
            int precio,
            String imagen,
            String descripcion,
            Categoria categoria,
            boolean oferta,
            int descuento) {

        if (productoRepository.existsByTituloIgnoreCase(titulo)) {
            return;
        }

        Producto producto = new Producto();

        producto.setTitulo(titulo);
        producto.setPrecio(BigDecimal.valueOf(precio));
        producto.setImagen(imagen);
        producto.setDescripcion(descripcion);
        producto.setCategoria(categoria);
        producto.setOferta(oferta);
        producto.setDescuento(descuento);
        producto.setStock(10);
        producto.setActivo(true);

        productoRepository.save(producto);
    }
}