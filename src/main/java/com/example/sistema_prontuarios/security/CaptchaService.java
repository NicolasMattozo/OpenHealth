package com.example.sistema_prontuarios.security;

import com.example.sistema_prontuarios.web.dto.CaptchaDto;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import javax.imageio.ImageIO;
import org.springframework.stereotype.Service;

@Service
public class CaptchaService {

    private static final String CARACTERES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int LARGURA = 160;
    private static final int ALTURA = 50;
    private static final Duration VALIDADE = Duration.ofMinutes(5);
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private record ItemCaptcha(String texto, Instant expiraEm) {
        boolean expirou(Instant agora) {
            return agora.isAfter(expiraEm);
        }
    }

    private final Map<String, ItemCaptcha> desafios = new ConcurrentHashMap<>();

    /** Gera um novo desafio com ID e imagem em Base64. */
    public CaptchaDto gerar() {
        limparExpirados();
        String id = UUID.randomUUID().toString();
        String texto = gerarTexto(5);
        desafios.put(id, new ItemCaptcha(texto, Instant.now().plus(VALIDADE)));

        String imagemBase64 = gerarImagemBase64(texto);
        return new CaptchaDto(id, imagemBase64);
    }

    /**
     * Valida e consome (remove) o desafio de uso único.
     * Retorna true somente se a resposta conferir (case-insensitive) e não estiver expirado.
     */
    public boolean validarEConsumir(String captchaId, String resposta) {
        if (captchaId == null || resposta == null) {
            return false;
        }
        ItemCaptcha item = desafios.remove(captchaId); // Remove imediatamente (uso único)
        if (item == null || item.expirou(Instant.now())) {
            return false;
        }
        return item.texto().equalsIgnoreCase(resposta.trim());
    }

    private void limparExpirados() {
        Instant agora = Instant.now();
        desafios.entrySet().removeIf(e -> e.getValue().expirou(agora));
    }

    private String gerarTexto(int tamanho) {
        StringBuilder sb = new StringBuilder(tamanho);
        for (int i = 0; i < tamanho; i++) {
            sb.append(CARACTERES.charAt(ALEATORIO.nextInt(CARACTERES.length())));
        }
        return sb.toString();
    }

    private String gerarImagemBase64(String texto) {
        BufferedImage imagem = new BufferedImage(LARGURA, ALTURA, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = imagem.createGraphics();

        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setColor(new Color(245, 247, 250)); // Fundo claro suave
        g.fillRect(0, 0, LARGURA, ALTURA);

        // Linhas de ruído para dificultar bots
        for (int i = 0; i < 6; i++) {
            g.setColor(new Color(180 + ALEATORIO.nextInt(50), 180 + ALEATORIO.nextInt(50), 180 + ALEATORIO.nextInt(50)));
            int x1 = ALEATORIO.nextInt(LARGURA);
            int y1 = ALEATORIO.nextInt(ALTURA);
            int x2 = ALEATORIO.nextInt(LARGURA);
            int y2 = ALEATORIO.nextInt(ALTURA);
            g.drawLine(x1, y1, x2, y2);
        }

        // Desenha os caracteres com pequenas variações de ângulo e cor
        Font fonte = new Font("Arial", Font.BOLD, 28);
        g.setFont(fonte);
        for (int i = 0; i < texto.length(); i++) {
            g.setColor(new Color(30 + ALEATORIO.nextInt(80), 40 + ALEATORIO.nextInt(80), 90 + ALEATORIO.nextInt(90)));
            int x = 20 + i * 26;
            int y = 35 + ALEATORIO.nextInt(6) - 3;
            g.drawString(String.valueOf(texto.charAt(i)), x, y);
        }

        g.dispose();

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            ImageIO.write(imagem, "png", baos);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao renderizar imagem do CAPTCHA.", e);
        }
    }
}