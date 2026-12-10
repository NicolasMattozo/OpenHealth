package com.example.sistema_prontuarios.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class RecuperacaoSenhaServiceTest {

    static class ComRelogio extends RecuperacaoSenhaService {
        Instant agora = Instant.parse("2026-12-09T12:00:00Z");

        ComRelogio() {
            super(new BCryptPasswordEncoder());
        }

        @Override
        protected Instant agora() {
            return agora;
        }

        void avancar(Duration d) {
            agora = agora.plus(d);
        }
    }

    @Test
    void geraCodigoDeSeisDigitosEConsomeNoUso() {
        var s = new ComRelogio();
        String codigo = s.gerarCodigo(1L).orElseThrow();
        assertTrue(codigo.matches("\\d{6}"));

        assertTrue(s.validarEConsumir(1L, codigo));
        assertFalse(s.validarEConsumir(1L, codigo)); // uso unico
    }

    @Test
    void invalidaCodigoAposCincoTentativasErradas() {
        var s = new ComRelogio();
        String codigo = s.gerarCodigo(1L).orElseThrow();
        String errado = codigo.equals("000000") ? "111111" : "000000";

        for (int i = 0; i < 4; i++) {
            assertFalse(s.validarEConsumir(1L, errado));
        }
        assertFalse(s.validarEConsumir(1L, errado)); // 5o erro: invalida
        assertFalse(s.validarEConsumir(1L, codigo)); // mesmo o certo nao funciona mais
    }

    @Test
    void codigoExpiraAposDezMinutos() {
        var s = new ComRelogio();
        String codigo = s.gerarCodigo(1L).orElseThrow();

        s.avancar(Duration.ofMinutes(11));
        assertFalse(s.validarEConsumir(1L, codigo));
    }

    @Test
    void respeitaCooldownDeSessentaSegundos() {
        var s = new ComRelogio();
        assertTrue(s.gerarCodigo(1L).isPresent());
        assertTrue(s.gerarCodigo(1L).isEmpty()); // imediato: bloqueado pelo cooldown

        s.avancar(Duration.ofSeconds(61));
        assertTrue(s.gerarCodigo(1L).isPresent()); // apos 60s: gera novo
    }
}