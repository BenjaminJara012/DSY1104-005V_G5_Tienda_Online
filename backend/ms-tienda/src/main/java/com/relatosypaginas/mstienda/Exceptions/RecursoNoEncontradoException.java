package com.relatosypaginas.mstienda.Exceptions;

public class RecursoNoEncontradoException
        extends RuntimeException {

    public RecursoNoEncontradoException(String mensaje) {
        super(mensaje);
    }
}