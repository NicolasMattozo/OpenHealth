import { useState, useCallback, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { CHAVE_AVISO, useAuth } from '../auth/AuthContext'
import { autenticacao } from '../api/endpoints'
import { Botao } from '../components/Botao'
import { CampoTexto } from '../components/Campos'
import { Icone } from '../components/Icone'
import { useEnvio } from '../utils/useEnvio'

export function LoginPage() {
  const { usuario, entrar } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [exigeCaptcha, setExigeCaptcha] = useState(false)
  const [captchaId, setCaptchaId] = useState('')
  const [captchaImagem, setCaptchaImagem] = useState('')
  const [captchaResposta, setCaptchaResposta] = useState('')
  const { enviando, erro, enviar } = useEnvio()
  const [aviso] = useState(() => {
    const texto = sessionStorage.getItem(CHAVE_AVISO)
    sessionStorage.removeItem(CHAVE_AVISO)
    return texto
  })

  const carregarNovoCaptcha = useCallback(async () => {
    try {
      const res = await autenticacao.gerarCaptcha()
      setCaptchaId(res.captchaId)
      setCaptchaImagem(res.imagemBase64)
      setCaptchaResposta('')
    } catch {
      // Ignora falha de rede temporaria
    }
  }, [])

  const submeter = async (e: FormEvent) => {
    e.preventDefault()
    await enviar(async () => {
      try {
        return await entrar(identificador, senha, captchaId || undefined, captchaResposta || undefined)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        if (msg.toLowerCase().includes('captcha') || msg.toLowerCase().includes('tentativas')) {
          setExigeCaptcha(true)
          carregarNovoCaptcha()
        } else if (exigeCaptcha) {
          carregarNovoCaptcha()
        }
        throw err
      }
    })
  }

  if (usuario) return <Navigate to={usuario.deveTrocarSenha ? '/trocar-senha' : '/'} replace />

  return (
    <div className="pagina-entrada">
      <div className="entrada-apresentacao">
        <span className="marca-icone grande">
          <Icone nome="coracao" tamanho={28} />
        </span>
        <h1>Sistema de Prontuários</h1>
        <p>
          Prontuário eletrônico para uma rede de instituições de saúde, com o paciente no controle de quem pode ver os
          seus dados.
        </p>
        <ul>
          <li>
            <Icone nome="escudo" /> Acesso entre instituições só com a autorização do paciente
          </li>
          <li>
            <Icone nome="olho" /> Toda consulta fica registrada na auditoria
          </li>
          <li>
            <Icone nome="documento" /> Histórico clínico completo em um só lugar
          </li>
        </ul>
      </div>

      <form className="cartao-entrada" onSubmit={submeter}>
        <h2>Entrar</h2>
        <p className="texto-suave">Use o seu e-mail. Pacientes também podem entrar com o CPF.</p>

        {aviso && <div className="faixa faixa-aviso">{aviso}</div>}
        {erro && (
          <div className="faixa faixa-erro" role="alert">
            {erro}
          </div>
        )}

        <CampoTexto
          rotulo="E-mail ou CPF"
          value={identificador}
          onChange={(e) => {
            setIdentificador(e.target.value)
            if (exigeCaptcha) {
              setExigeCaptcha(false)
              setCaptchaId('')
              setCaptchaResposta('')
            }
          }}
          autoComplete="username"
          autoFocus
          required
        />
        <CampoTexto
          rotulo="Senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
          required
        />

        {exigeCaptcha && (
          <div style={{ marginTop: '1rem', padding: '0.85rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: '#334155' }}>
              Verificação de segurança (CAPTCHA)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              {captchaImagem ? (
                <img
                  src={captchaImagem}
                  alt="Código CAPTCHA"
                  style={{ borderRadius: '6px', border: '1px solid #cbd5e1', height: '45px' }}
                />
              ) : (
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Carregando desafio...</span>
              )}
              <Botao
                type="button"
                variante="fantasma"
                pequeno
                onClick={carregarNovoCaptcha}
                icone="atividade"
                title="Gerar outro código"
              >
                Novo código
              </Botao>
            </div>
            <CampoTexto
              rotulo="Digite os caracteres acima"
              value={captchaResposta}
              onChange={(e) => setCaptchaResposta(e.target.value)}
              required={exigeCaptcha}
              autoComplete="off"
            />
          </div>
        )}

        <Botao type="submit" carregando={enviando} className="btn-bloco" style={{ marginTop: '1rem' }}>
          Entrar
        </Botao>
             <Link to="/recuperar-senha" className="link-voltar">
       Esqueceu sua senha?
     </Link>
      </form>
    </div>
  )
}