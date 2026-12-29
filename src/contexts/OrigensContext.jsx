import { useCallback, useEffect, useMemo, useState } from 'react'
import { exigir } from '../lib/dados.js'
import { buscarEmBlocos } from '../lib/partidas.js'
import { buscarSuperligas, siglaDa } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useLiga } from './liga.js'
import { OrigensContext } from './origens.js'

// Nacionalidade quase nunca muda: fica guardada no aparelho por um dia. Resposta: { br: { pais, ids: [...] } }
const GUARDA = 'nacionalidades'
const UM_DIA = 24 * 60 * 60 * 1000
async function buscarNacionalidades() {
  try {
    const { em, dados } = JSON.parse(localStorage.getItem(GUARDA))
    if (Date.now() - em < UM_DIA) return dados
  } catch {
    // nada guardado ou aparelho sem espaço: busca
  }
  const dados = exigir(await supabase.rpc('mapa_nacionalidades_curto'))
  try {
    localStorage.setItem(GUARDA, JSON.stringify({ em: Date.now(), dados }))
  } catch {
    // sem espaço: só não guarda
  }
  return dados
}

async function buscarBandeiras() {
  const [clubes, jogadores] = await Promise.all([
    buscarEmBlocos(() => supabase.rpc('mapa_origem_clubes').order('clube_id'), (l) => l.clube_id),
    buscarNacionalidades(),
  ])
  return {
    clubes: new Map(clubes.map((l) => [l.clube_id, l])),
    jogadores: new Map(Object.entries(jogadores).flatMap(([codigo, { pais, ids }]) => ids.map((id) => [id, { jogador_id: id, codigo, pais }]))),
  }
}

// Superliga de cada clube
async function buscarSuperligaDosClubes() {
  const [superligas, clubes] = await Promise.all([
    buscarSuperligas(),
    supabase.from('clubes').select('id, superliga_id').not('superliga_id', 'is', null).order('id').then(exigir),
  ])
  const porId = new Map(superligas.map((s) => [s.id, { nome: s.nome, sigla: siglaDa(s) }]))
  return { superligas: new Map(clubes.map((c) => [c.id, porId.get(c.superliga_id)])) }
}

// Escudo de cada clube (o próprio do admin, se houver; senão o link padrão)
async function buscarEscudos() {
  const linhas = exigir(await supabase.rpc('mapa_escudos').order('clube_id'))
  return { escudos: new Map(linhas.map((l) => [l.clube_id, l.url])) }
}

// Apelido do dono de cada clube que tem dono
async function buscarDonos() {
  const linhas = exigir(await supabase.from('clubes').select('id, perfis!dono_id(apelido)').not('dono_id', 'is', null))
  return { donos: new Map(linhas.map((l) => [l.id, l.perfis?.apelido])) }
}

// Carrega uma vez, depois do login, de onde vem cada clube e cada jogador (bandeiras e siglas).
// Fica em memória enquanto o app estiver aberto; o cruzamento com as listas é feito pelo id.
export function OrigensProvider({ children }) {
  const [origens, setOrigens] = useState({ clubes: new Map(), jogadores: new Map(), superligas: new Map(), escudos: new Map(), donos: new Map() })
  const { versao: versaoDoDia } = useLiga()

  useEffect(() => {
    let ativo = true
    // Cargas separadas: a falha de uma não apaga a outra (sem o mapa, o item só não aparece)
    for (const buscar of [buscarBandeiras, buscarSuperligaDosClubes, buscarEscudos]) {
      buscar()
        .then((parte) => ativo && setOrigens((atual) => ({ ...atual, ...parte })))
        .catch(() => {})
    }
    return () => {
      ativo = false
    }
  }, [])

  // Clube pode trocar de dono: confere a cada dia da liga
  useEffect(() => {
    let ativo = true
    buscarDonos()
      .then((parte) => ativo && setOrigens((atual) => ({ ...atual, ...parte })))
      .catch(() => {})
    return () => {
      ativo = false
    }
  }, [versaoDoDia])

  const atualizarEscudos = useCallback(() => buscarEscudos().then((parte) => setOrigens((atual) => ({ ...atual, ...parte }))), [])
  const valor = useMemo(() => ({ ...origens, atualizarEscudos }), [origens, atualizarEscudos])

  return <OrigensContext.Provider value={valor}>{children}</OrigensContext.Provider>
}
