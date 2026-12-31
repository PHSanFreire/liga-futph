// Comissão técnica (RPCs staff_clube, staff_mercado, contratar_staff, demitir_staff, renovar_staff)

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

export const momentos = {
  alta: ['▲ Em alta', 'text-success-400'],
  normal: ['Momento normal', 'text-slate-400'],
  baixa: ['▼ Em baixa', 'text-red-400'],
}

// bonus: pontos na nota de cada titular (0 = treinador médio, qualidade 50)
export function textoDoBonus(bonus) {
  const n = Number(bonus)
  if (Math.abs(n) < 0.05) return 'O time rende o normal'
  return `O time rende ${numero.format(n)} ponto por jogador`
}

// erro: quanto ele se engana ao avaliar o elenco (0 = não erra)
export function textoDoErro(erro) {
  const n = Number(erro)
  if (n <= 0) return 'Escala o melhor time'
  if (n < 1.5) return 'Erra pouco na escalação'
  if (n < 3) return 'Às vezes deixa gente melhor no banco'
  return 'Erra bastante na escalação'
}

export const mentalidades = { '-2': 'Muito defensivo', '-1': 'Defensivo', 0: 'Equilibrado', 1: 'Ofensivo', 2: 'Muito ofensivo' }

// Tipo de jogador que ele escolhe entre dois parecidos
export const preferencias = {
  marcacao: 'Prefere quem marca',
  tecnica: 'Prefere os técnicos',
  velocidade: 'Prefere os velozes',
  fisico: 'Prefere os fortes',
  meio: 'Prefere meio-campo cheio',
  jovens: 'Aposta nos jovens',
  experiencia: 'Confia nos experientes',
}

// Scout: a região que ele conhece melhor e o tipo de jogador que procura (vêm do banco, em regiao e estilo)
export const regioesDoScout = {
  sulamericano: 'América do Sul',
  iberico: 'Espanha e Portugal',
  britanico: 'Ilhas Britânicas',
  frances: 'França, Bélgica e Holanda',
  germanico: 'Alemanha e centro da Europa',
  nordico: 'Países nórdicos',
  mediterraneo: 'Itália, Grécia e Turquia',
  leste: 'Leste da Europa',
  africano: 'África',
  resto: 'Ásia, Oceania e América do Norte',
}
export const estilosDoScout = {
  jovem: 'Procura jovens',
  experiente: 'Procura experientes',
  tecnico: 'Procura os técnicos',
  veloz: 'Procura os velozes',
  forte: 'Procura os fortes',
}

const pct = (n) => `${Math.abs(Math.round(n))}%`
const sinal = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0)

// Cargos da comissão. efeito(x): x vai de -1 (atrapalha muito) a +1 (ajuda muito); 0 é o normal.
export const cargos = {
  treinador: { nome: 'Treinador', plural: 'treinadores', resumo: 'Com 50 o time rende o normal; acima melhora, abaixo piora e ele erra na escalação.' },
  fisiologista: {
    nome: 'Fisiologista',
    plural: 'fisiologistas',
    resumo: 'Bom: o time cansa menos e se machuca menos.',
    efeito: (x) => (sinal(Math.round(x * 20)) === 0 ? 'Cansaço e lesões no normal' : `Cansa ${pct(x * 20)} ${x > 0 ? 'menos' : 'mais'} e risco de lesão ${pct(x * 35)} ${x > 0 ? 'menor' : 'maior'}`),
  },
  medico: {
    nome: 'Médico',
    plural: 'médicos',
    resumo: 'Bom: as lesões duram menos.',
    efeito: (x) => (sinal(Math.round(x * 40)) === 0 ? 'Recuperação no tempo normal' : `Lesões ${pct(x * 40)} mais ${x > 0 ? 'curtas' : 'longas'}`),
  },
  diretor: {
    nome: 'Diretor',
    plural: 'diretores',
    resumo: 'Bom: os clubes-máquina vendem mais barato a você e os jogadores aceitam salário menor.',
    efeito: (x) => (Math.abs(x) < 0.1 ? 'Negocia pelo preço normal' : `Compras e salários ${Math.abs(x * 5).toFixed(1).replace('.', ',')}% mais ${x > 0 ? 'baratos' : 'caros'}`),
  },
  olheiro: {
    nome: 'Olheiro',
    plural: 'olheiros',
    resumo: 'Acha garotos para a sua base, mais na região dele, e indica alguns para você decidir.',
    efeito: (x) => (x > 0.2 ? 'Traz mais talentos para a base' : x < -0.2 ? 'Perde os talentos para outros clubes' : 'Acha talentos na média'),
  },
  scout: {
    nome: 'Scout',
    plural: 'scouts',
    resumo: 'Diz até onde um jogador pode evoluir. Quanto melhor, menor a margem. As sugestões puxam para a região e o tipo de jogador dele.',
    efeito: (x) => `Margem de ${Math.round(1 + (50 - 50 * x) * 0.09)} pontos para cima ou para baixo`,
  },
  analista: {
    nome: 'Analista de desempenho',
    plural: 'analistas',
    resumo: 'Bom: o time rende mais contra adversários de força parecida. Contra time muito mais forte ou mais fraco, não muda nada.',
    efeito: (x) => (Math.abs(x) < 0.1 ? 'Jogos parelhos no normal' : `Em jogo parelho, até ${numero.format(x * 0.5)} ponto por jogador`),
  },
  psicologo: {
    nome: 'Psicólogo',
    plural: 'psicólogos',
    resumo: 'Bom: o time rende mais em mata-mata e reage depois de duas ou mais derrotas seguidas.',
    efeito: (x) => (Math.abs(x) < 0.1 ? 'Mata-mata e má fase no normal' : `Em mata-mata e má fase, até ${numero.format(x * 0.5)} ponto por jogador`),
  },
  comercial: {
    nome: 'Gerente comercial',
    plural: 'gerentes comerciais',
    resumo: 'Bom: o clube ganha mais com patrocínio e bilheteria.',
    efeito: (x) => (Math.round(x * 15) === 0 ? 'Patrocínio e bilheteria no normal' : `Patrocínio e bilheteria ${pct(x * 15)} ${x > 0 ? 'maiores' : 'menores'}`),
  },
}

export const departamentos = ['fisiologista', 'medico', 'diretor', 'olheiro', 'scout', 'analista', 'psicologo', 'comercial']

// Multa escolhida no contrato: meses de salário e quanto ela mexe no salário pedido. Igual a _staff_nivel_multa no banco
export const NIVEIS_MULTA = [
  { nivel: 1, nome: 'Baixa', meses: 24, fator: 0.9 },
  { nivel: 2, nome: 'Normal', meses: 48, fator: 1 },
  { nivel: 3, nome: 'Alta', meses: 96, fator: 1.15 },
  { nivel: 4, nome: 'Muito alta', meses: 144, fator: 1.3 },
]
export function comMulta(base, { meses, fator }) {
  const salario = Math.round((Number(base) * fator) / 100) * 100
  return { salario, multa: Math.round((salario * meses) / 1000) * 1000 }
}
