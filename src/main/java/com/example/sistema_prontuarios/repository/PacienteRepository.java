package com.example.sistema_prontuarios.repository;

import com.example.sistema_prontuarios.domain.Paciente;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PacienteRepository extends JpaRepository<Paciente, String> {

    @Query("select p from Paciente p where p.usuario.id = :idUsuario")
    Optional<Paciente> buscarPorUsuario(@Param("idUsuario") Long idUsuario);

    /** CPF exato ou parte do nome. O curinga do LIKE usa "!" como escape (o texto ja vem escapado). */
    @Query("select p from Paciente p join p.usuario u "
         + "where p.cpf = :cpf or lower(u.nome) like lower(concat('%', :nome, '%')) escape '!' "
         + "order by u.nome")
    List<Paciente> buscar(@Param("cpf") String cpf, @Param("nome") String nome, Pageable pageable);

    /**
     * Verifica se o paciente possui atendimento efetivo (nao cancelado)
     * ou solicitacao de acesso APROVADA na instituicao informada.
     * Se o paciente revogar o acesso e nunca tiver tido atendimento efetivo, retorna false.
     */
    @Query("select count(p) > 0 from Paciente p "
         + "where p.cpf = :cpf and ("
         + "  exists ("
         + "    select 1 from Atendimento a "
         + "    where a.prontuario.cpfPaciente = p.cpf "
         + "    and a.instituicao.cnpj = :cnpj "
         + "    and a.status <> com.example.sistema_prontuarios.domain.enums.StatusAtendimento.CANCELADO"
         + "  ) or exists ("
         + "    select 1 from SolicitacaoAcesso s "
         + "    where s.paciente.cpf = p.cpf "
         + "    and s.instituicao.cnpj = :cnpj "
         + "    and s.status = com.example.sistema_prontuarios.domain.enums.StatusSolicitacao.APROVADA"
         + "  )"
         + ")")
    boolean possuiHistoricoNaInstituicao(@Param("cpf") String cpf, @Param("cnpj") String cnpj);

    /** Busca por nome restrita aos pacientes com atendimento efetivo ou acesso aprovado na instituicao. */
    @Query("select p from Paciente p join p.usuario u "
         + "where lower(u.nome) like lower(concat('%', :nome, '%')) escape '!' "
         + "and ("
         + "  exists ("
         + "    select 1 from Atendimento a "
         + "    where a.prontuario.cpfPaciente = p.cpf "
         + "    and a.instituicao.cnpj = :cnpj "
         + "    and a.status <> com.example.sistema_prontuarios.domain.enums.StatusAtendimento.CANCELADO"
         + "  ) or exists ("
         + "    select 1 from SolicitacaoAcesso s "
         + "    where s.paciente.cpf = p.cpf "
         + "    and s.instituicao.cnpj = :cnpj "
         + "    and s.status = com.example.sistema_prontuarios.domain.enums.StatusSolicitacao.APROVADA"
         + "  )"
         + ") "
         + "order by u.nome")
    List<Paciente> buscarPorNomeNaInstituicao(@Param("cnpj") String cnpj,
                                             @Param("nome") String nome,
                                             Pageable pageable);
}