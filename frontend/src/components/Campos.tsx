import { useId, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface CampoProps {
  id: string
  rotulo: string
  erro?: string
  dica?: string
  larga?: boolean
  children: ReactNode
}

/**
 * Rotulo + controle + dica/erro. O rotulo aponta para o controle (htmlFor) e a dica/erro ficam
 * em aria-describedby, entao o nome do campo para leitores de tela e so o rotulo.
 */
export function Campo({ id, rotulo, erro, dica, larga, children }: CampoProps) {
  return (
    <div className={`campo ${larga ? 'larga' : ''} ${erro ? 'com-erro' : ''}`}>
      <label htmlFor={id} className="campo-rotulo">
        {rotulo}
      </label>
      {children}
      {dica && !erro && (
        <small id={`${id}-dica`} className="campo-dica">
          {dica}
        </small>
      )}
      {erro && (
        <small id={`${id}-erro`} role="alert" className="campo-erro">
          {erro}
        </small>
      )}
    </div>
  )
}

type PropsComuns = { rotulo: string; erro?: string; dica?: string; larga?: boolean }

function descricaoDe(id: string, erro?: string, dica?: string) {
  return erro ? `${id}-erro` : dica ? `${id}-dica` : undefined
}

export function CampoTexto({ rotulo, erro, dica, larga, id: idFixo, ...resto }: PropsComuns & InputHTMLAttributes<HTMLInputElement>) {
  const gerado = useId()
  const id = idFixo ?? gerado
  return (
    <Campo id={id} rotulo={rotulo} erro={erro} dica={dica} larga={larga}>
      <input id={id} className="entrada" aria-describedby={descricaoDe(id, erro, dica)} aria-invalid={erro ? true : undefined} {...resto} />
    </Campo>
  )
}

export function CampoAreaTexto({ rotulo, erro, dica, larga, id: idFixo, ...resto }: PropsComuns & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const gerado = useId()
  const id = idFixo ?? gerado
  return (
    <Campo id={id} rotulo={rotulo} erro={erro} dica={dica} larga={larga}>
      <textarea id={id} className="entrada" rows={3} aria-describedby={descricaoDe(id, erro, dica)} aria-invalid={erro ? true : undefined} {...resto} />
    </Campo>
  )
}

export function CampoSelect({
  rotulo,
  erro,
  dica,
  larga,
  children,
  id: idFixo,
  ...resto
}: PropsComuns & SelectHTMLAttributes<HTMLSelectElement>) {
  const gerado = useId()
  const id = idFixo ?? gerado
  return (
    <Campo id={id} rotulo={rotulo} erro={erro} dica={dica} larga={larga}>
      <select id={id} className="entrada" aria-describedby={descricaoDe(id, erro, dica)} aria-invalid={erro ? true : undefined} {...resto}>
        {children}
      </select>
    </Campo>
  )
}

export function CampoCheck({
  rotulo,
  dica,
  id: idFixo,
  ...resto
}: { rotulo: string; dica?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const gerado = useId()
  const id = idFixo ?? gerado
  return (
    <div className="campo-check">
      <input id={id} type="checkbox" aria-describedby={dica ? `${id}-dica` : undefined} {...resto} />
      <div>
        <label htmlFor={id}>{rotulo}</label>
        {dica && (
          <small id={`${id}-dica`} className="campo-dica">
            {dica}
          </small>
        )}
      </div>
    </div>
  )
}
export interface GrupoBuscaOpcao {
  titulo: string
  itens: readonly string[]
}

interface CampoBuscaOpcaoProps extends PropsComuns {
  value: string
  onChange: (valor: string) => void
  filtrar: (busca: string) => GrupoBuscaOpcao[]
  aoSair?: (valor: string) => string | null
  placeholder?: string
  disabled?: boolean
}

/** Campo pesquisavel com lista agrupada, limpeza rapida e selecao via mouse ou teclado. */
export function CampoBuscaOpcao({
  rotulo,
  erro,
  dica,
  larga,
  value,
  onChange,
  filtrar,
  aoSair,
  placeholder,
  disabled,
}: CampoBuscaOpcaoProps) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [indiceAtivo, setIndiceAtivo] = useState(-1)

  const grupos = filtrar(value)
  const planos = grupos.flatMap((g) => g.itens)

  const selecionar = (item: string) => {
    onChange(item)
    setAberto(false)
    setIndiceAtivo(-1)
  }

  const aoPressionarTecla = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!aberto && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setAberto(true)
      return
    }
    if (!aberto) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndiceAtivo((i) => (planos.length === 0 ? -1 : (i + 1) % planos.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndiceAtivo((i) => (planos.length === 0 ? -1 : (i <= 0 ? planos.length - 1 : i - 1)))
    } else if (e.key === 'Enter' && indiceAtivo >= 0 && planos[indiceAtivo]) {
      e.preventDefault()
      selecionar(planos[indiceAtivo])
    } else if (e.key === 'Escape') {
      setAberto(false)
      setIndiceAtivo(-1)
    }
  }

  let posicaoGlobal = -1

  return (
    <Campo id={id} rotulo={rotulo} erro={erro} dica={dica} larga={larga}>
      <div className="campo-autocomplete">
        <div className="autocomplete-caixa">
          <input
            id={id}
            type="text"
            className="entrada"
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete="off"
            role="combobox"
            aria-expanded={aberto}
            aria-autocomplete="list"
            aria-describedby={descricaoDe(id, erro, dica)}
            aria-invalid={erro ? true : undefined}
            onFocus={() => setAberto(true)}
            onChange={(e) => {
              onChange(e.target.value)
              setAberto(true)
              setIndiceAtivo(-1)
            }}
            onKeyDown={aoPressionarTecla}
            onBlur={() => {
              setAberto(false)
              setIndiceAtivo(-1)
              if (aoSair && value.trim()) {
                const oficial = aoSair(value)
                if (oficial) onChange(oficial)
              }
            }}
          />
          {value && !disabled && (
            <button
              type="button"
              className="autocomplete-limpar"
              aria-label="Limpar especialidade"
              onMouseDown={(e) => {
                e.preventDefault()
                onChange('')
                setAberto(true)
                setIndiceAtivo(-1)
              }}
            >
              ×
            </button>
          )}
        </div>

        {aberto && !disabled && (
          <div className="autocomplete-lista" role="listbox">
            {grupos.length === 0 ? (
              <div className="autocomplete-vazio">Nenhuma especialidade ou área encontrada.</div>
            ) : (
              grupos.map((grupo) => (
                <div key={grupo.titulo}>
                  <div className="autocomplete-grupo">{grupo.titulo}</div>
                  {grupo.itens.map((item) => {
                    posicaoGlobal += 1
                    const ativo = posicaoGlobal === indiceAtivo
                    const selecionado = item === value
                    return (
                      <button
                        key={item}
                        type="button"
                        role="option"
                        aria-selected={selecionado}
                        className={`autocomplete-opcao ${ativo ? 'ativa' : ''} ${selecionado ? 'selecionada' : ''}`}
                        onMouseDown={(e) => {
                          e.preventDefault()
                          selecionar(item)
                        }}
                      >
                        {item}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Campo>
  )
}