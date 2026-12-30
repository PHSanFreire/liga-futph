import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { textoDaNoticia } from '../lib/disponibilidade.js'
import { data, moeda } from '../lib/formato.js'
import { novidadesRecentes } from '../lib/novidades.js'
import { supabase } from '../lib/supabase.js'
import { buscarNoticiasDaSerie, chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'
import Escudo from './Escudo.jsx'
import FaixaRolante from './FaixaRolante.jsx'
import HoraReal from './HoraReal.jsx'
import Odds from './Odds.jsx'

function Item({ item, nome }) {
  const clube = (id) => (
    <span className="inline-flex min-w-0 items-center gap-1">
      <Escudo id={id} className="size-4" />
      <span className="truncate">{nome(id)}</span>
    </span>
  )
  const jogo = item.item_tipo === 'partida' || item.item_tipo === 'proximo'
  return (
    <Link
      to={jogo || item.item_tipo === 'caixa' ? `/clubes/${item.clube_a_id}` : `/jogadores?jogador=${item.jogador_id}`}
      draggable="false"
      className="flex h-16 max-w-[24rem] flex-col justify-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 text-sm font-medium whitespace-nowrap hover:border-emerald-400/60"
    >
      <span className="text-[11px] font-semibold text-ouro">
        {item.motivo}{' '}
        <span className="font-normal text-slate-500">
          {item.item_tipo === 'lesao' && item.clube_a_id && `· ${nome(item.clube_a_id)} `}· {data(item.dia)}
        </span>
        {item.item_tipo === 'proximo' && <Odds id={item.ref_id} className="ml-2" />}
      </span>
      <span className="flex items-center gap-1.5">
        {jogo ? (
          <>
            {clube(item.clube_a_id)}
            <b className="font-display text-emerald-400 tabular-nums">{item.item_tipo === 'partida' ? `${item.gols_a} x ${item.gols_b}` : 'x'}</b>
            {clube(item.clube_b_id)}
            {item.item_tipo === 'proximo' && <HoraReal dia={item.dia} curta className="ml-auto pl-2" />}
          </>
        ) : item.item_tipo === 'lesao' ? (
          <>
            <Escudo id={item.clube_a_id} className="size-4" />
            <span className="truncate">{item.jogador_nome}</span>
            <span className={`text-xs ${textoDaNoticia(item.motivo).boa ? 'text-success-400' : 'text-red-400'}`}>{textoDaNoticia(item.motivo, item.valor).texto}</span>
          </>
        ) : item.item_tipo === 'caixa' ? (
          // Boato da imprensa sobre o dinheiro do clube: o texto vem em jogador_nome
          <>
            <Escudo id={item.clube_a_id} className="size-4" />
            <span className="line-clamp-2 text-xs leading-tight whitespace-normal">{item.jogador_nome}</span>
          </>
        ) : item.item_tipo === 'aposentadoria' ? (
          <>
            {clube(item.clube_a_id)}
            <span className="truncate">{item.jogador_nome}</span>
            <span className="text-xs text-slate-400">parou aos {Number(item.valor)} anos</span>
          </>
        ) : (
          <>
            {item.clube_b_id && <Escudo id={item.clube_b_id} className="size-4" />}
            <span className="max-w-48 shrink-0 truncate">{item.jogador_nome}</span>
            <span aria-hidden="true" className="text-slate-500">→</span>
            {item.clube_a_id ? clube(item.clube_a_id) : 'Agente livre'}
            <span className="text-xs text-emerald-400">{moeda(item.valor)}</span>
          </>
        )}
      </span>
    </Link>
  )
}

// O que mudou no jogo, na frente das notícias
const Novidade = ({ item }) => (
  <Link to="/noticias?ver=novidades" draggable="false" className="flex h-16 max-w-[24rem] flex-col justify-center gap-1 rounded-xl border border-sky-700 bg-sky-950/60 px-3 text-sm font-medium whitespace-nowrap">
    <span className="text-[11px] font-semibold text-sky-300">Novidade no jogo</span>
    <span className="truncate">{item.titulo}</span>
  </Link>
)

// Notícias da competição passando devagar para o lado
export default function FaixaNoticias({ superligaId, nivel, copaId, nomes, className = '' }) {
  const buscar = useCallback(
    () => (copaId ? supabase.rpc('noticias_competicao', { p_copa: copaId, p_imprensa: true }) : buscarNoticiasDaSerie(superligaId, nivel)),
    [superligaId, nivel, copaId],
  )
  const { dados } = useConsulta(buscar, { guardar: chaves.noticias(superligaId, nivel, copaId) })
  const [novidades] = useState(() => novidadesRecentes())
  if (!dados?.length) return null
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  return (
    <FaixaRolante
      rotulo="Notícias da competição"
      itens={[
        ...novidades.map((n) => ({ chave: `nov-${n.id}`, no: <Novidade item={n} /> })),
        ...dados.map((item) => ({ chave: `${item.item_tipo}-${item.ref_id}`, no: <Item item={item} nome={nome} /> })),
      ]}
      // Poucas notícias: repete até encher a tela, para a volta não deixar buraco
      repetir={Math.max(1, Math.ceil(8 / (dados.length + novidades.length)))}
      className={className}
    />
  )
}
