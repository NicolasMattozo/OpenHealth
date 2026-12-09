package com.example.sistema_prontuarios.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class TentativasLoginServiceTest {

    static class ComRelogio extends TentativasLoginService {
        Instant agora = Instant.parse("2026-11-19T12:00:00Z");

        @Override
        protected Instant agora() {
            return agora;
        }

        void avancar(Duration d) {
            agora = agora.plus(d);
        }
    }

    @Test
    void iniciaSemExigirCaptcha() {
        var s = new ComRelogio();
        assertFalse(s.exigeCaptcha("maria@teste.com"));
        assertEquals(0, s.getTentativas("maria@teste.com"));
    }

    @Test
    void quatroFalhasNaoExigemCaptcha() {
        var s = new ComRelogio();
        for (int i = 0; i < 4; i++) {
            s.registrarFalha("maria@teste.com");
        }
        assertFalse(s.exigeCaptcha("maria@teste.com"));
        assertEquals(4, s.getTentativas("maria@teste.com"));
    }

    @Test
    void quintaFalhaExigeCaptcha() {
        var s = new ComRelogio();
        for (int i = 0; i < 5; i++) {
            s.registrarFalha("maria@teste.com");
        }
        assertTrue(s.exigeCaptcha("maria@teste.com"));
    }

    @Test
    void loginComSucessoZeraTentativas() {
        var s = new ComRelogio();
        for (int i = 0; i < 5; i++) {
            s.registrarFalha("maria@teste.com");
        }
        assertTrue(s.exigeCaptcha("maria@teste.com"));
        s.limpar("maria@teste.com");
        assertFalse(s.exigeCaptcha("maria@teste.com"));
        assertEquals(0, s.getTentativas("maria@teste.com"));
    }

    @Test
    void falhasExpiramApos15MinutosSemNovasTentativas() {
        var s = new ComRelogio();
        for (int i = 0; i < 5; i++) {
            s.registrarFalha("maria@teste.com");
        }
        assertTrue(s.exigeCaptcha("maria@teste.com"));

        s.avancar(Duration.ofMinutes(16));
        assertFalse(s.exigeCaptcha("maria@teste.com"));
        assertEquals(0, s.getTentativas("maria@teste.com"));
    }

    @Test
    void normalizaEmailECpf() {
        var s = new ComRelogio();
        for (int i = 0; i < 5; i++) {
            s.registrarFalha("123.456.789-00");
        }
        assertTrue(s.exigeCaptcha("12345678900"));
    }
}