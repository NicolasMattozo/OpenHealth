package com.example.sistema_prontuarios.web;

import com.example.sistema_prontuarios.audit.Auditar;
import com.example.sistema_prontuarios.security.CaptchaService;
import com.example.sistema_prontuarios.service.AuthService;
import com.example.sistema_prontuarios.web.dto.CaptchaDto;
import com.example.sistema_prontuarios.web.dto.EsqueciSenhaRequest;
import com.example.sistema_prontuarios.web.dto.LoginRequest;
import com.example.sistema_prontuarios.web.dto.LoginResponse;
import com.example.sistema_prontuarios.web.dto.RedefinirSenhaRequest;
import com.example.sistema_prontuarios.web.dto.TrocarSenhaRequest;
import com.example.sistema_prontuarios.web.dto.UsuarioLogadoDto;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final CaptchaService captchaService;

    public AuthController(AuthService authService, CaptchaService captchaService) {
        this.authService = authService;
        this.captchaService = captchaService;
    }

    @Auditar(acao = "LOGIN", recurso = "USUARIO")
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest requisicao) {
        return authService.login(requisicao.identificador(), requisicao.senha(),
                requisicao.captchaId(), requisicao.captchaResposta());
    }

    /** Endpoint publico para solicitar codigo de recuperacao de senha. */
    @Auditar(acao = "SOLICITAR_RECUPERACAO_SENHA", recurso = "USUARIO")
    @PostMapping("/esqueci-senha")
    public Map<String, String> esqueciSenha(@Valid @RequestBody EsqueciSenhaRequest requisicao) {
        authService.solicitarRecuperacaoSenha(requisicao.identificador());
        return Map.of("mensagem",
                "Se houver uma conta ativa com esses dados, enviamos um código de 6 dígitos para o e-mail cadastrado.");
    }

    /** Endpoint publico para validar o codigo de 6 digitos e definir a nova senha. */
    @Auditar(acao = "REDEFINIR_SENHA", recurso = "USUARIO")
    @PostMapping("/redefinir-senha")
    public Map<String, String> redefinirSenha(@Valid @RequestBody RedefinirSenhaRequest requisicao) {
        authService.redefinirSenha(requisicao.identificador(), requisicao.codigo(), requisicao.novaSenha());
        return Map.of("mensagem", "Senha redefinida com sucesso. Você já pode entrar com a nova senha.");
    }

    /** Endpoint público para obter um novo desafio de CAPTCHA. */
    @GetMapping("/captcha")
    public CaptchaDto gerarCaptcha() {
        return captchaService.gerar();
    }

    /** Verifica se determinado identificador já atingiu o limite de tentativas e exige CAPTCHA. */
    @GetMapping("/status-captcha")
    public Map<String, Boolean> statusCaptcha(@RequestParam String identificador) {
        return Map.of("exigeCaptcha", authService.verificarSeExigeCaptcha(identificador));
    }

    /** Dados atualizados do usuario dono do token. */
    @GetMapping("/me")
    public UsuarioLogadoDto me(@AuthenticationPrincipal Jwt jwt) {
        return authService.usuarioLogado(Long.valueOf(jwt.getSubject()));
    }

    /** Obrigatorio no primeiro acesso (senha temporaria). Devolve um token novo, ja com os papeis. */
    @Auditar(acao = "TROCAR_SENHA", recurso = "USUARIO")
    @PostMapping("/trocar-senha")
    public LoginResponse trocarSenha(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody TrocarSenhaRequest requisicao) {
        return authService.trocarSenha(Long.valueOf(jwt.getSubject()), requisicao.senhaAtual(), requisicao.novaSenha());
    }
}