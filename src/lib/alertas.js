import { data, moeda } from './formato.js'

const FUNCOES = { treinador: 'treinador', fisiologista: 'fisiologista', medico: 'médico', scout: 'scout', diretor: 'diretor', olheiro: 'olheiro', analista: 'analista de desempenho', psicologo: 'psicólogo', comercial: 'gerente comercial' }
const URGENTE = 60 // dias da liga

const faltam = (n) => (n <= 0 ? 'acaba hoje' : n === 1 ? 'falta 1 dia' : `faltam ${n} dias`)

// Só o que é urgente (selo do menu e da roda): contrato com 60 dias ou menos, clube sem treinador elenco cheio com proposta aberta e compra obrigatória chegando
export const contarUrgentes = (a) => (a ? Number(a.cheio > 0) + (a.aumentos ?? []).length + (a.compras ?? []).length + [...a.contratos, ...a.staff].filter((c) => c.dias <= URGENTE).length + Number(a.vagas.includes('treinador')) : 0)

// Lista pronta para a tela: jogos contra outros donos e, depois, do mais grave para o menos. Os dados vêm de alertas_do_clube (PendenciasContext).
// titulo e texto: caixa do Início; curto: barrinha do Meu Clube
export function montarAlertas(a) {
  const curtas = a.curtas.map((c) => c.pos)
  const duelos = (a.duelos ?? []).map((d) => ({ chave: `d-${d.id}`, duelo: true, titulo: `Duelo contra ${d.apelido}`, curto: `Duelo contra ${d.apelido} (${d.adversario}), ${data(d.dia)}`, texto: `${d.competicao}, ${d.em_casa ? 'em casa' : 'fora'}.`, para: '/meu-clube#escalacao' }))
  const convites = (a.amistosos ?? []).map((c) => ({ chave: `am-${c.id}`, urgente: false, titulo: `${c.clube} quer um amistoso`, curto: `${c.clube} quer um amistoso em ${data(c.dia)}`, texto: `Dia ${data(c.dia)}. Sem resposta até ${data(c.ate)}, o jogo fica marcado.`, para: '/meu-clube?amistosos=1' }))
  // cheio: quantas propostas de compra ou empréstimo estão abertas com o elenco no limite (0 = tem vaga)
  const abertas = `${a.cheio} ${a.cheio === 1 ? 'proposta aberta' : 'propostas abertas'}`
  const outros = [
    ...(a.cheio > 0 ? [{ chave: 'cheio', urgente: true, titulo: `Elenco cheio: ${a.elenco} jogadores`, curto: `Elenco cheio (${a.elenco}) com ${abertas}`, texto: `Você tem ${abertas}. Sem vaga, ${a.cheio === 1 ? 'ela cai' : 'elas caem'}: venda, empreste ou libere alguém.`, para: '/meu-clube#elenco' }] : []),
    ...(a.aumentos ?? []).map((j) => ({ chave: `au-${j.id}`, urgente: true, titulo: `${j.nome} quer aumento`, curto: `${j.nome} quer aumento: ${moeda(j.pede)}/mês`, texto: `${j.clubes} clubes foram atrás dele. Responda até ${data(j.ate)}.`, para: '/meu-clube#aumentos' })),
    ...(a.compras ?? []).map((c) => ({ chave: `co-${c.id}`, urgente: true, titulo: `Compra obrigatória de ${c.nome}`, curto: `Compra de ${c.nome} em ${data(c.fim)}: ${c.falta ? 'falta dinheiro' : moeda(c.valor)}`, texto: `Em ${data(c.fim)} saem ${moeda(c.valor)}. ${c.falta ? 'Hoje falta dinheiro: ele volta e você paga multa.' : 'Mantenha o valor em caixa.'}`, para: '/meu-clube#elenco' })),
    ...convites,
    ...a.vagas.map((f) => ({ chave: `v-${f}`, urgente: f === 'treinador', titulo: `Seu clube está sem ${FUNCOES[f] ?? f}`, curto: `Sem ${FUNCOES[f] ?? f}`, texto: f === 'treinador' ? 'O time inteiro rende menos sem ele.' : 'O cargo vago rende abaixo do normal.', para: '/mercado?aba=treinadores' })),
    ...[
      ...a.contratos.map((c) => ({ ...c, chave: `c-${c.id}`, quem: c.nome, titulo: `Contrato de ${c.nome} (${c.posicao} ${c.nota})`, para: `/meu-clube?renovar=${c.id}` })),
      ...a.staff.map((s) => ({ ...s, chave: `s-${s.id}`, quem: `${s.nome}, ${FUNCOES[s.funcao] ?? s.funcao}`, titulo: `Contrato de ${s.nome}, ${FUNCOES[s.funcao] ?? s.funcao}`, para: '/meu-clube#comissao' })),
    ]
      .sort((x, y) => x.dias - y.dias)
      .map((c) => ({ ...c, urgente: c.dias <= URGENTE, curto: `Contrato de ${c.quem}: ${faltam(c.dias)}`, texto: `Acaba em ${data(c.fim)} (${faltam(c.dias)}). Se não renovar, ele sai de graça.` })),
    ...(a.parando ?? []).map((j) => ({ chave: `p-${j.id}`, urgente: false, titulo: `${j.nome} (${j.posicao} ${j.nota}) vai se aposentar`, curto: `${j.nome} para no fim da temporada`, texto: 'Joga até o fim da temporada. Procure um substituto.', para: '/mercado?aba=sugestoes' })),
    // só nos 45 dias depois da virada
    ...(a.aposentados ?? []).map((j) => ({ chave: `a-${j.id}`, urgente: false, titulo: `${j.nome} (${j.posicao} ${j.nota}) se aposentou`, curto: `${j.nome} se aposentou aos ${j.idade} anos`, texto: `Parou aos ${j.idade} anos e saiu do elenco. O salário dele também sai da folha.`, para: '/mercado?aba=sugestoes' })),
    ...(curtas.length > 0 ? [{ chave: 'curtas', urgente: a.elenco < 20, titulo: `Faltam opções de ${curtas.join(', ')}`, curto: `Faltam opções de ${curtas.join(', ')}`, texto: `Seu elenco tem ${a.elenco} jogadores. O scout separou quem cabe no caixa.`, para: '/mercado?aba=sugestoes' }] : []),
  ].sort((x, y) => Number(y.urgente) - Number(x.urgente))
  return [...duelos, ...outros]
}
