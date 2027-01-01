// Conta a história de um jogo com o que o banco guarda (RPC jogo_detalhe). Nada aqui é inventado: só frases sobre gols, trocas, notas e cartões.

// Lances em ordem de minuto, com o placar depois de cada gol. Cartões e lesões não têm minuto: ficam à parte
export function lancesDoJogo({ jogo, gols, atuacoes }) {
  const nomes = new Map(atuacoes.map((a) => [a.jogador_id, a.nome]))
  const trocas = atuacoes
    .filter((a) => a.entrou > 0)
    .map((a) => ({ tipo: 'troca', chave: `t-${a.jogador_id}`, minuto: a.entrou, clube_id: a.clube_id, entra: a, sai: { jogador_id: a.substituiu, nome: nomes.get(a.substituiu) } }))
  const lances = [...gols.map((g) => ({ ...g, tipo: 'gol', chave: `g-${g.id}` })), ...trocas].sort((a, b) => a.minuto - b.minuto || (a.tipo === 'gol' ? -1 : 1))
  let casa = 0
  let fora = 0
  for (const l of lances) {
    if (l.tipo !== 'gol') continue
    if (l.clube_id === jogo.mandante_id) casa += 1
    else fora += 1
    l.placar = `${casa} x ${fora}`
  }
  return lances
}

// O melhor em campo: maior nota; no empate, quem fez mais gols
export const melhorEmCampo = (atuacoes) => atuacoes.filter((a) => a.nota != null).reduce((m, a) => (!m || Number(a.nota) > Number(m.nota) || (Number(a.nota) === Number(m.nota) && a.gols > m.gols) ? a : m), null)

const aos = (minuto) => (minuto === 1 ? 'no primeiro minuto' : `aos ${minuto} minutos`)

export function textoDoJogo({ jogo, gols, atuacoes, ocorrencias }) {
  const casa = jogo.gols_mandante
  const fora = jogo.gols_visitante
  const nome = (id) => (id === jogo.mandante_id ? jogo.mandante : jogo.visitante)
  const frases = []
  const venceuCasa = casa > fora
  const vencedor = casa === fora ? null : venceuCasa ? jogo.mandante_id : jogo.visitante_id
  const diferenca = Math.abs(casa - fora)

  // Quem chegou a ficar atrás no placar e com que vantagem
  let saldo = 0
  let piorCasa = 0
  let piorFora = 0
  for (const g of gols) {
    saldo += g.clube_id === jogo.mandante_id ? 1 : -1
    piorCasa = Math.min(piorCasa, saldo)
    piorFora = Math.min(piorFora, -saldo)
  }

  if (vencedor) {
    const perdedor = vencedor === jogo.mandante_id ? jogo.visitante_id : jogo.mandante_id
    const placar = `${Math.max(casa, fora)} x ${Math.min(casa, fora)}`
    const virada = (venceuCasa ? piorCasa : piorFora) < 0
    frases.push(`${nome(vencedor)} ${diferenca >= 4 ? 'goleou' : 'venceu'} ${nome(perdedor)} por ${placar}${virada ? ', de virada' : ''}${venceuCasa ? ', em casa' : ', fora de casa'}.`)
    const [forte, fraco] = venceuCasa ? [jogo.forca_visitante, jogo.forca_mandante] : [jogo.forca_mandante, jogo.forca_visitante]
    if (Number(fraco) > 0 && Number(forte) / Number(fraco) >= 2) frases.push(`Foi zebra: ${nome(perdedor)} entrou como favorito.`)
  } else {
    frases.push(casa === 0 ? `${jogo.mandante} e ${jogo.visitante} não saíram do 0 x 0.` : `${jogo.mandante} e ${jogo.visitante} empataram em ${casa} x ${fora}.`)
    if (piorCasa <= -2) frases.push(`${jogo.mandante} buscou o empate depois de estar ${-piorCasa} gols atrás.`)
    else if (piorFora <= -2) frases.push(`${jogo.visitante} buscou o empate depois de estar ${-piorFora} gols atrás.`)
  }
  if (jogo.vencedor_penaltis_id) frases.push(`Nos pênaltis, deu ${nome(jogo.vencedor_penaltis_id)}${jogo.penaltis_vencedor == null ? '' : `, por ${jogo.penaltis_vencedor} x ${jogo.penaltis_perdedor}`}.`)

  if (gols.length > 0) frases.push(`${gols[0].jogador} abriu o placar ${aos(gols[0].minuto)}.`)
  if (gols.length > 1) {
    const ultimo = gols.at(-1)
    const decidiu = vencedor && diferenca === 1 && ultimo.clube_id === vencedor
    const empatou = !vencedor
    if (decidiu) frases.push(`${ultimo.jogador} fez o gol da vitória ${aos(ultimo.minuto)}.`)
    else if (empatou) frases.push(`${ultimo.jogador} deixou tudo igual ${aos(ultimo.minuto)}.`)
  }
  for (const a of atuacoes.filter((x) => x.gols >= 2)) frases.push(a.gols === 2 ? `${a.nome} marcou duas vezes.` : `${a.nome} fez ${a.gols} gols.`)
  for (const a of atuacoes.filter((x) => x.entrou > 0 && x.gols > 0)) frases.push(`${a.nome} saiu do banco para marcar.`)
  for (const o of ocorrencias.filter((x) => x.tipo === 'vermelho')) frases.push(`${o.jogador} (${nome(o.clube_id)}) foi expulso.`)
  return frases.join(' ')
}
