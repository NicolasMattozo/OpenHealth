import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { autenticacao } from '../api/endpoints'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import { Botao } from '../components/Botao'
import { CampoTexto } from '../components/Campos'
import { Icone } from '../components/Icone'
import { useEnvio } from '../utils/useEnvio'

export function RecuperarSenhaPage() {
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const navegar = useNavigate()

  const [etapa, setEtapa] = useState<'solicitar' | 'redefinir'>('solicitar')
  const [identificador, setIdentificador] = useState('')
  const [codigo, setCodigo] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mensagemEnvio, setMensagemEnvio] = useState<string | null>(null)
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const { enviando, erro, campos, enviar, limparErro } = useEnvio()

  if (usuario) return <Navigate to={usuario.deveTrocarSenha ? '/trocar-senha' : '/'} replace />

  const solicitarCodigo = async (e: FormEvent) => {
    e.preventDefault()
    setErroLocal(null)
    const limpo = identificador.trim()
    if (!limpo) return setErroLocal('Informe o seu e-mail ou CPF.')

    const res = await enviar(() => autenticacao.esqueciSenha(limpo))
    if (res) {
      setMensagemEnvio(res.mensagem)
      setEtapa('redefinir')
    }
  }

  const redefinir = async (e: FormEvent) => {
    e.preventDefault()
    setErroLocal(null)
    const codigoLimpo = codigo.trim()
    if (!/^\d{6}$/.test(codigoLimpo)) return setErroLocal('O código de verificação deve ter 6 dígitos numéricos.')
    if (novaSenha.length < 8) return setErroLocal('A nova senha precisa ter pelo menos 8 caracteres.')
    if (novaSenha !== confirmacao) return setErroLocal('A confirmação não é igual à nova senha.')

    const res = await enviar(() => autenticacao.redefinirSenha(identificador.trim(), codigoLimpo, novaSenha))
    if (res) {
      avisos.sucesso(res.mensagem)
      navegar('/login', { replace: true })
    }
  }

  return (
    <div className="pagina-entrada pagina-simples">
      <form className="cartao-entrada" onSubmit={etapa === 'solicitar' ? solicitarCodigo : redefinir}>
        <span className="marca-icone grande">
          <Icone nome="cadeado" tamanho={26} />
        </span>
        <h2>{etapa === 'solicitar' ? 'Esqueceu sua senha?' : 'Redefinir senha'}</h2>
        <p className="texto-suave">
          {etapa === 'solicitar'
            ? 'Informe o seu e-mail ou CPF para receber um código de verificação de 6 dígitos.'
            : 'Digite o código de 6 dígitos e escolha uma nova senha.'}
        </p>

        {etapa === 'redefinir' && mensagemEnvio && (
          <div className="faixa faixa-aviso">
            {mensagemEnvio} (Em ambiente local, confira o código no terminal do backend.)
          </div>
        )}

        {(erroLocal || erro) && (
          <div className="faixa faixa-erro" role="alert">
            {erroLocal ?? erro}
          </div>
        )}

        {etapa === 'solicitar' ? (
          <>
            <CampoTexto
              rotulo="E-mail ou CPF"
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
            <Botao type="submit" carregando={enviando} className="btn-bloco">
              Enviar código
            </Botao>
          </>
        ) : (
          <>
            <CampoTexto
              rotulo="Código de verificação"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              inputMode="numeric"
              maxLength={6}
              dica="6 dígitos numéricos (válido por 10 minutos)."
              erro={campos.codigo}
              autoComplete="one-time-code"
              autoFocus
              required
            />
            <CampoTexto
              rotulo="Nova senha"
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              autoComplete="new-password"
              dica="Mínimo de 8 caracteres."
              erro={campos.novaSenha}
              required
            />
            <CampoTexto
              rotulo="Repita a nova senha"
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              autoComplete="new-password"
              required
            />
            <Botao type="submit" carregando={enviando} className="btn-bloco">
              Salvar nova senha
            </Botao>
            <Botao
              variante="fantasma"
              className="btn-bloco"
              style={{ marginTop: '0.5rem' }}
              onClick={() => {
                setEtapa('solicitar')
                setCodigo('')
                setErroLocal(null)
                limparErro()
              }}
            >
              Solicitar outro código
            </Botao>
          </>
        )}

        <Link to="/login" className="link-voltar">
          Voltar para o login
        </Link>
      </form>
    </div>
  )
}