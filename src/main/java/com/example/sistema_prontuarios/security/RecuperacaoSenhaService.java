package com.example.sistema_prontuarios.security;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Gera e valida codigos numericos temporarios (6 digitos) em memoria para recuperacao de senha.
 * O codigo expira em 10 minutos, tem uso unico e e invalidado apos 5 tentativas incorretas.
 */
@Service
public class RecuperacaoSenhaService {

    static final Duration VALIDADE = Duration.ofMinutes(10);
    static final Duration COOLDOWN_REENVIO = Duration.ofSeconds(60);
    static final int MAX_TENTATIVAS_CODIGO = 5;
    private static final Duration INTERVALO_LIMPEZA = Duration.ofMinutes(5);
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private record CodigoRecuperacao(String codigoHash, Instant criadoEm, Instant expiraEm, int tentativasErradas) {
        boolean expirou(Instant agora) {
            return agora.isAfter(expiraEm);
        }

        boolean emCooldown(Instant agora) {
            return !expirou(agora) && !agora.isAfter(criadoEm.plus(COOLDOWN_REENVIO));
        }
    }

    private final Map<Long, CodigoRecuperacao> codigos = new ConcurrentHashMap<>();
    private final PasswordEncoder encoder;
    private volatile Instant proximaLimpeza = Instant.MIN;

    public RecuperacaoSenhaService(PasswordEncoder encoder) {
        this.encoder = encoder;
    }

    protected Instant agora() {
        return Instant.now();
    }

    /**
     * Gera um codigo de 6 digitos e armazena apenas o hash em memoria.
     * Retorna vazio se ainda estiver dentro do cooldown de 60 segundos (evita flood/spam).
     */
    public Optional<String> gerarCodigo(Long idUsuario) {
        if (idUsuario == null) {
            return Optional.empty();
        }
        Instant agora = agora();
        limparSeNecessario(agora);

        CodigoRecuperacao existente = codigos.get(idUsuario);
        if (existente != null && existente.emCooldown(agora)) {
            return Optional.empty();
        }

        String codigo = String.format("%06d", ALEATORIO.nextInt(1_000_000));
        codigos.put(idUsuario, new CodigoRecuperacao(
                encoder.encode(codigo),
                agora,
                agora.plus(VALIDADE),
                0));
        return Optional.of(codigo);
    }

    /**
     * Confere o codigo informado. Se conferir, consome (uso unico) e retorna true.
     * Se errar, contabiliza tentativa e invalida o codigo ao atingir 5 erros.
     */
    public boolean validarEConsumir(Long idUsuario, String codigoDigitado) {
        if (idUsuario == null || codigoDigitado == null || codigoDigitado.isBlank()) {
            return false;
        }
        String limpo = codigoDigitado.trim();
        Instant agora = agora();
        boolean[] valido = { false };

        codigos.computeIfPresent(idUsuario, (id, item) -> {
            if (item.expirou(agora)) {
                return null;
            }
            if (encoder.matches(limpo, item.codigoHash())) {
                valido[0] = true;
                return null; // Uso unico: consome ao validar
            }
            int novasTentativas = item.tentativasErradas() + 1;
            if (novasTentativas >= MAX_TENTATIVAS_CODIGO) {
                return null; // Excedeu 5 erros: invalida o codigo
            }
            return new CodigoRecuperacao(item.codigoHash(), item.criadoEm(), item.expiraEm(), novasTentativas);
        });

        return valido[0];
    }

    private void limparSeNecessario(Instant agora) {
        if (agora.isBefore(proximaLimpeza)) {
            return;
        }
        proximaLimpeza = agora.plus(INTERVALO_LIMPEZA);
        codigos.entrySet().removeIf(e -> e.getValue().expirou(agora));
    }
}