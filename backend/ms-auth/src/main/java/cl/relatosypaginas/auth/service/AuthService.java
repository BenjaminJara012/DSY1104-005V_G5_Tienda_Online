
package cl.relatosypaginas.auth.service;

import cl.relatosypaginas.auth.dto.*;
import cl.relatosypaginas.auth.model.*;
import cl.relatosypaginas.auth.repository.*;
import cl.relatosypaginas.auth.security.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.UUID;
import java.util.Locale;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${app.jwt.refresh-expiration}")
    private long refreshExpiration;

    public AuthService(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.usuarioRepository = usuarioRepository;
        this.refreshRepository = refreshRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        Usuario usuario = usuarioRepository
                .findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Credenciales incorrectas"
                ));

        if (!passwordEncoder.matches(
                request.password(),
                usuario.getPassword()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Credenciales incorrectas"
            );
        }

        return crearRespuesta(usuario);
    }

    private AuthResponse crearRespuesta(Usuario usuario) {

        String accessToken = jwtService.generarToken(usuario);

        String refreshToken = UUID.randomUUID().toString()
                + UUID.randomUUID().toString();

        RefreshToken sesion = RefreshToken.builder()
                .token(hashToken(refreshToken))
                .usuario(usuario)
                .expiracion(
                    Instant.now().plusMillis(refreshExpiration)
                )
                .build();

        refreshRepository.save(sesion);

        return new AuthResponse(
                accessToken,
                refreshToken,
                usuario.getId(),
                usuario.getNombre(),
                usuario.getEmail(),
                usuario.getRol().name()
        );
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest request) {

        RefreshToken sesion = refreshRepository
                .findByToken(hashToken(request.refreshToken()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Refresh token invalido"
                ));

        if (!sesion.getExpiracion().isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token expirado"
            );
        }

        Usuario usuario = sesion.getUsuario();

        refreshRepository.delete(sesion);

        return crearRespuesta(usuario);
    }

    @Transactional
    public void logout(RefreshRequest request) {

        refreshRepository.deleteByToken(
                hashToken(request.refreshToken())
        );
    }

    private String hashToken(String token) {

        try {
            byte[] hash = MessageDigest
                    .getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));

            return Base64.getEncoder().encodeToString(hash);

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
