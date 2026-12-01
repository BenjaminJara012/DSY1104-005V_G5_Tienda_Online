package cl.relatosypaginas.auth.controller;

import cl.relatosypaginas.auth.dto.*;
import cl.relatosypaginas.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticacion")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @Valid @RequestBody RefreshRequest request
    ) {
        return ResponseEntity.ok(authService.refresh(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @Valid @RequestBody RefreshRequest request
    ) {
        authService.logout(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<?> me(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Map<String, Object> usuario = new HashMap<>();

        usuario.put("id", jwt.getClaims().get("id"));
        usuario.put("nombre", jwt.getClaimAsString("nombre"));
        usuario.put("email", jwt.getSubject());
        usuario.put("rol", jwt.getClaimAsString("rol"));

        return ResponseEntity.ok(usuario);
    }

    @GetMapping("/admin")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<?> admin() {
        return ResponseEntity.ok(Map.of(
            "mensaje", "Acceso autorizado al administrador"
        ));
    }

    @GetMapping("/vendedor")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<?> vendedor() {
        return ResponseEntity.ok(Map.of(
            "mensaje", "Acceso autorizado al vendedor"
        ));
    }
}
