
package cl.relatosypaginas.auth.config;

import cl.relatosypaginas.auth.model.Rol;
import cl.relatosypaginas.auth.model.Usuario;
import cl.relatosypaginas.auth.repository.UsuarioRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

@Configuration
@SecurityScheme(
    name = "bearerAuth",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    bearerFormat = "JWT"
)
public class DemoData {

    @Value("${app.demo.password}")
    private String demoPassword;

    @Bean
    CommandLineRunner cargarUsuarios(
            UsuarioRepository repository,
            PasswordEncoder encoder
    ) {

        return args -> {

            if (demoPassword == null || demoPassword.isBlank()) {
                return;
            }

            crearUsuario(
                repository,
                encoder,
                "Administrador",
                "admin@ejemplo.cl",
                Rol.ADMIN
            );

            crearUsuario(
                repository,
                encoder,
                "Vendedor",
                "vendedor@ejemplo.cl",
                Rol.VENDEDOR
            );

            crearUsuario(
                repository,
                encoder,
                "Cliente",
                "cliente@ejemplo.cl",
                Rol.CLIENTE
            );
        };
    }

    private void crearUsuario(
            UsuarioRepository repository,
            PasswordEncoder encoder,
            String nombre,
            String email,
            Rol rol
    ) {

        if (!repository.existsByEmail(email)) {

            Usuario usuario = Usuario.builder()
                    .nombre(nombre)
                    .email(email)
                    .password(encoder.encode(demoPassword))
                    .rol(rol)
                    .build();

            repository.save(usuario);

            System.out.println(
                    "Usuario creado: " + email
            );
        }
    }
}
