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
    resumo: 'Bom: mais chance de os melhores garotos caírem na sua base.',
    efeito: (x) => (x > 0.2 ? 'Traz mais talentos para a base' : x < -0.2 ? 'Perde os talentos para outros clubes' : 'Acha talentos na média'),
  },
  scout: {
    nome: 'Scout',
    plural: 'scouts',
    resumo: 'Diz até onde um jogador pode evoluir. Quanto melhor, menor a margem.',
    efeito: (x) => `Margem de ${Math.round(1 + (50 - 50 * x) * 0.09)} pontos para cima ou para baixo`,
  },
}

export const departamentos = ['fisiologista', 'medico', 'diretor', 'olheiro', 'scout']
