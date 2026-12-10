package com.example.sistema_prontuarios.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RedefinirSenhaRequest(
        @NotBlank @Size(max = 200) String identificador,
        @NotBlank @Pattern(regexp = "\\d{6}", message = "Informe o código de 6 dígitos.") String codigo,
        @NotBlank @Size(min = 8, max = 72, message = "A nova senha deve ter entre 8 e 72 caracteres.") String novaSenha) {
}