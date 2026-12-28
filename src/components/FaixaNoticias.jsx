import { useCallback, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { tempoDaLesao } from '../lib/disponibilidade.js'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Escudo from './Escudo.jsx'
import Odds from './Odds.jsx'

const VELOCIDADE = 28 // pixels por segundo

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
      to={jogo ? `/clubes/${item.clube_a_id}` : `/jogadores?jogador=${item.jogador_id}`}
      draggable="false"
      className="flex h-16 max-w-[24rem] flex-col justify-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 text-sm font-medium whitespace-nowrap hover:border-emerald-400/60"
    >
      <span className="text-[11px] font-semibold text-ouro">
        {item.motivo} <span className="font-normal text-slate-500">· {data(item.dia)}</span>
        {item.item_tipo === 'proximo' && <Odds id={item.ref_id} className="ml-2" />}
      </span>
      <span className="flex items-center gap-1.5">
        {jogo ? (
          <>
            {clube(item.clube_a_id)}
            <b className="font-display text-emerald-400 tabular-nums">{item.item_tipo === 'partida' ? `${item.gols_a} x ${item.gols_b}` : 'x'}</b>
            {clube(item.clube_b_id)}
          </>
        ) : item.item_tipo === 'lesao' ? (
          <>
            <span className="truncate">{item.jogador_nome}</span>
            <span className="text-xs text-red-400">fora por {tempoDaLesao(item.valor)}</span>
          </>
        ) : (
          <>
            <span className="truncate">{item.jogador_nome}</span>
            <span aria-hidden="true" className="text-slate-500">→</span>
            {item.clube_a_id ? clube(item.clube_a_id) : 'Agente livre'}
            <span className="text-xs text-emerald-400">{moeda(item.valor)}</span>
          </>
        )}
      </span>
    </Link>
  )
}

// Notícias da competição passando devagar para o lado. Para com o mouse em cima, com o dedo ou com o foco,
// e dá para arrastar. Com "reduzir movimento" no aparelho, fica parada.
export default function FaixaNoticias({ superligaId, nivel, copaId, nomes, className = '' }) {
  const buscar = useCallback(
    () => supabase.rpc('noticias_competicao', copaId ? { p_copa: copaId } : { p_superliga: superligaId, p_nivel: nivel }),
    [superligaId, nivel, copaId],
  )
  const { dados } = useConsulta(buscar)
  const caixa = useRef(null)
  const parada = useRef(0)
  const quantos = dados?.length ?? 0

  useEffect(() => {
    const el = caixa.current
    if (!el || quantos === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let quadro
    let antes = performance.now()
    let x = el.scrollLeft
    const andar = (agora) => {
      const passou = Math.min(agora - antes, 100)
      antes = agora
      if (agora < parada.current) x = el.scrollLeft
      else {
        x += (VELOCIDADE * passou) / 1000
        // A lista vem duas vezes: ao passar da primeira, volta ao começo sem salto
        const volta = el.scrollWidth / 2
        if (x >= volta) x -= volta
        el.scrollLeft = x
      }
      quadro = requestAnimationFrame(andar)
    }
    quadro = requestAnimationFrame(andar)
    return () => cancelAnimationFrame(quadro)
  }, [quantos, buscar])

  if (quantos === 0) return null
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  // Poucas notícias: repete até encher a tela, para a volta não deixar buraco
  const vezes = Math.max(1, Math.ceil(8 / quantos))
  const fila = Array.from({ length: vezes }, () => dados).flat()
  const segurar = () => (parada.current = Infinity)
  const soltar = (ms) => () => (parada.current = performance.now() + ms)

  return (
    <div
      ref={caixa}
      role="region"
      aria-label="Notícias da competição"
      onMouseEnter={segurar}
      onMouseLeave={soltar(300)}
      onTouchStart={segurar}
      onTouchEnd={soltar(2500)}
      onTouchCancel={soltar(2500)}
      onFocus={segurar}
      onBlur={soltar(300)}
      className={`min-w-0 relative overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      <ul className="flex w-max">
        {[0, 1].flatMap((copia) =>
          fila.map((item, i) => (
            <li key={`${copia}-${i}`} aria-hidden={copia === 1 || i >= quantos} inert={copia === 1 || i >= quantos} className="shrink-0 pr-2">
              <Item item={item} nome={nome} />
            </li>
          )),
        )}
      </ul>
    </div>
  )
}
