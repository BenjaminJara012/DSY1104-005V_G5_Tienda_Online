
package cl.relatosypaginas.auth.dto;

public record AuthResponse(
    String token,
    String refreshToken,
    Long id,
    String nombre,
    String email,
    String rol
) {}
