package com.example.sistema_prontuarios.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/**
 * Controla tentativas incorretas de login.
 * A partir da 5a falha dentro da janela de 15 minutos, exige a resolução de CAPTCHA
 * para novas tentativas. O estado fica em memória e expira após 15 min sem novas tentativas.
 */
@Service
public class TentativasLoginService {

    public static final int LIMITE_PARA_CAPTCHA = 5;
    static final Duration JANELA = Duration.ofMinutes(15);
    private static final Duration INTERVALO_LIMPEZA = Duration.ofMinutes(5);

    private record Registro(int falhas, Instant ultimaFalha) {
        boolean foraDaJanela(Instant agora) {
            return agora.isAfter(ultimaFalha.plus(JANELA));
        }
    }

    private final Map<String, Registro> mapa = new ConcurrentHashMap<>();
    private volatile Instant proximaLimpeza = Instant.MIN;

    protected Instant agora() {
        return Instant.now();
    }

    /** Retorna true se este identificador acumulou 5 ou mais falhas recentes e precisa resolver CAPTCHA. */
    public boolean exigeCaptcha(String identificador) {
        String chave = normalizar(identificador);
        Registro r = mapa.get(chave);
        if (r == null) {
            return false;
        }
        if (r.foraDaJanela(agora())) {
            mapa.remove(chave, r);
            return false;
        }
        return r.falhas() >= LIMITE_PARA_CAPTCHA;
    }

    public int getTentativas(String identificador) {
        Registro r = mapa.get(normalizar(identificador));
        if (r == null || r.foraDaJanela(agora())) {
            return 0;
        }
        return r.falhas();
    }

    public void registrarFalha(String identificador) {
        String chave = normalizar(identificador);
        Instant agora = agora();
        limparSeNecessario(agora);
        mapa.compute(chave, (k, r) -> {
            int falhas = (r == null || r.foraDaJanela(agora)) ? 1 : r.falhas() + 1;
            return new Registro(falhas, agora);
        });
    }

    public void limpar(String identificador) {
        mapa.remove(normalizar(identificador));
    }

    private void limparSeNecessario(Instant agora) {
        if (agora.isBefore(proximaLimpeza)) {
            return;
        }
        proximaLimpeza = agora.plus(INTERVALO_LIMPEZA);
        mapa.entrySet().removeIf(e -> e.getValue().foraDaJanela(agora));
    }

    private static String normalizar(String identificador) {
        if (identificador == null) {
            return "";
        }
        String limpo = identificador.trim();
        if (limpo.contains("@")) {
            return limpo.toLowerCase();
        }
        return limpo.replaceAll("\\D", "");
    }
}