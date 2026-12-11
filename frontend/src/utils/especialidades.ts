export interface GrupoOpcoes {
  titulo: string
  itens: readonly string[]
}

export const ESPECIALIDADES_MEDICAS = [
  'Acupuntura',
  'Alergia e Imunologia',
  'Anestesiologia',
  'Angiologia',
  'Cardiologia',
  'Cirurgia Cardiovascular',
  'Cirurgia da Mão',
  'Cirurgia de Cabeça e Pescoço',
  'Cirurgia do Aparelho Digestivo',
  'Cirurgia Geral',
  'Cirurgia Oncológica',
  'Cirurgia Pediátrica',
  'Cirurgia Plástica',
  'Cirurgia Torácica',
  'Cirurgia Vascular',
  'Clínica Médica',
  'Coloproctologia',
  'Dermatologia',
  'Endocrinologia e Metabologia',
  'Endoscopia',
  'Gastroenterologia',
  'Genética Médica',
  'Geriatria',
  'Ginecologia e Obstetrícia',
  'Hematologia e Hemoterapia',
  'Homeopatia',
  'Infectologia',
  'Mastologia',
  'Medicina de Emergência',
  'Medicina de Família e Comunidade',
  'Medicina do Trabalho',
  'Medicina do Tráfego',
  'Medicina Esportiva',
  'Medicina Física e Reabilitação',
  'Medicina Intensiva',
  'Medicina Legal e Perícia Médica',
  'Medicina Nuclear',
  'Medicina Preventiva e Social',
  'Nefrologia',
  'Neurocirurgia',
  'Neurologia',
  'Nutrologia',
  'Oftalmologia',
  'Oncologia Clínica',
  'Ortopedia e Traumatologia',
  'Otorrinolaringologia',
  'Patologia',
  'Patologia Clínica / Medicina Laboratorial',
  'Pediatria',
  'Pneumologia',
  'Psiquiatria',
  'Radiologia e Diagnóstico por Imagem',
  'Radioterapia',
  'Reumatologia',
  'Urologia',
] as const

export const AREAS_ATUACAO_MEDICA = [
  'Administração em Saúde',
  'Alergia e Imunologia Pediátrica',
  'Angiorradiologia e Cirurgia Endovascular',
  'Atendimento ao Queimado',
  'Auditoria Médica',
  'Cardiointensivismo',
  'Cardiologia Pediátrica',
  'Cirurgia Bariátrica',
  'Cirurgia Crânio-Maxilo-Facial',
  'Cirurgia do Trauma',
  'Cirurgia Videolaparoscópica',
  'Citopatologia',
  'Densitometria Óssea',
  'Dor',
  'Ecocardiografia',
  'Ecografia Vascular com Doppler',
  'Eletrofisiologia Clínica Invasiva',
  'Emergência Pediátrica',
  'Endocrinologia Pediátrica',
  'Endoscopia Digestiva',
  'Endoscopia Ginecológica',
  'Endoscopia Respiratória',
  'Ergometria',
  'Estimulação Cardíaca Eletrônica Implantável',
  'Foniatria',
  'Gastroenterologia Pediátrica',
  'Hansenologia',
  'Hematologia e Hemoterapia Pediátrica',
  'Hemodinâmica e Cardiologia Intervencionista',
  'Hepatologia',
  'Infectologia Hospitalar',
  'Infectologia Pediátrica',
  'Mamografia',
  'Medicina Aeroespacial',
  'Medicina do Adolescente',
  'Medicina do Sono',
  'Medicina Fetal',
  'Medicina Intensiva Pediátrica',
  'Medicina Marítima e Hiperbárica',
  'Medicina Paliativa',
  'Medicina Tropical',
  'Nefrologia Pediátrica',
  'Neonatologia',
  'Neurofisiologia Clínica',
  'Neurologia Pediátrica',
  'Neurorradiologia',
  'Nutrição Parenteral e Enteral',
  'Nutrição Parenteral e Enteral Pediátrica',
  'Nutrologia Pediátrica',
  'Oncogenética',
  'Oncologia Pediátrica',
  'Pneumologia Pediátrica',
  'Psicogeriatria',
  'Psicoterapia',
  'Psiquiatria da Infância e Adolescência',
  'Psiquiatria Forense',
  'Radiologia Intervencionista e Angiorradiologia',
  'Reprodução Assistida',
  'Reumatologia Pediátrica',
  'Sexologia',
  'Toxicologia Médica',
  'Transplante de Medula Óssea',
  'Ultrassonografia em Ginecologia e Obstetrícia',
  'Ultrassonografia Geral',
] as const

export const GRUPOS_ESPECIALIDADES: GrupoOpcoes[] = [
  { titulo: 'Especialidades médicas', itens: ESPECIALIDADES_MEDICAS },
  { titulo: 'Áreas de atuação médica', itens: AREAS_ATUACAO_MEDICA },
]

export const TODAS_ESPECIALIDADES = new Set<string>([...ESPECIALIDADES_MEDICAS, ...AREAS_ATUACAO_MEDICA])

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** Se o usuário digitou o nome exato (mesmo sem acento/maiúscula), devolve a forma oficial. */
export function encontrarEspecialidadeExata(valor: string): string | null {
  const alvo = normalizarTexto(valor)
  if (!alvo) return null
  for (const item of TODAS_ESPECIALIDADES) {
    if (normalizarTexto(item) === alvo) return item
  }
  return null
}

/**
 * Filtra por grupo priorizando:
 * 0 = começa exatamente com o termo digitado (ex.: "a" -> Acupuntura, Alergia...)
 * 1 = alguma palavra começa com o termo (ex.: "pediatr" -> Cirurgia Pediátrica...)
 * 2 = contém o termo no meio
 */
export function filtrarEspecialidades(busca: string): GrupoOpcoes[] {
  const termo = normalizarTexto(busca)
  if (!termo) return GRUPOS_ESPECIALIDADES

  const prioridade = (item: string): number | null => {
    const norm = normalizarTexto(item)
    if (norm.startsWith(termo)) return 0
    if (norm.split(/[\s/\-]+/).some((p) => p.startsWith(termo))) return 1
    if (norm.includes(termo)) return 2
    return null
  }

  return GRUPOS_ESPECIALIDADES.map((grupo) => {
    const ordenados = grupo.itens
      .map((item) => ({ item, rank: prioridade(item) }))
      .filter((x): x is { item: string; rank: number } => x.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.item.localeCompare(b.item, 'pt-BR'))
      .map((x) => x.item)

    return { titulo: grupo.titulo, itens: ordenados }
  }).filter((g) => g.itens.length > 0)
}