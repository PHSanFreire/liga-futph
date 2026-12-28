import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FichaDaDisputa from './FichaDaDisputa.jsx'
import PerfilScout from './PerfilScout.jsx'
import PosBadge from './PosBadge.jsx'
import QuemNegociar from './QuemNegociar.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'
import Idade from './Idade.jsx'

const GRUPOS = [
  ['elenco', 'Para completar o elenco', 'Posições em que você tem poucas opções. Gastam até 35% do seu caixa cada um.'],
  ['agora', 'Reforços para agora', 'Melhoram o time já, mas custam caro.'],
  ['barato', 'Bons e baratos', 'Também entram no time, gastando até 15% do seu caixa.'],
  ['futuro', 'Apostas para o futuro', 'Jovens que podem passar o seu titular. Os números são a estimativa do scout.'],
]

const VONTADE = {
  aceita: ['Quer vir', 'text-success-400'],
  pede: ['Vai pedir aumento', 'text-amber-300'],
}

function Sugestao({ s, clube, aoAbrir }) {
  const [vontade, cor] = VONTADE[s.decisao] ?? []
  return (
    <li>
      <button
        type="button"
        onClick={aoAbrir}
        className="flex w-full items-start gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-left hover:border-emerald-400/50"
      >
        <NotaBadge nota={s.nota} className="size-10 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">
              <BandeiraJogador id={s.id} className="mr-1.5" />
              {s.nome}
            </span>
            <PosBadge pos={s.posicao} className="shrink-0" />
          </span>
          <span className="block truncate text-xs text-slate-400">
            <Idade idade={s.idade} posicao={s.posicao} className="mr-1.5" />
            {s.clube_id && <BandeiraClube id={s.clube_id} className="mr-1" />}
            {s.clube_id ? (clube?.nome ?? '—') : 'Agente livre'}
          </span>
          <span className="mt-1 block text-sm text-slate-300">
            {s.grupo === 'elenco' ? (
              <>
                De {s.pos}, rende <b className="text-success-400">{s.rende}</b>. {s.sai ? `${s.sai}, seu titular, rende ${s.base}.` : `Hoje ninguém joga aí no seu time.`}
              </>
            ) : s.grupo === 'futuro' ? (
              <>
                Pode chegar a <b className="text-success-400">{s.min} a {s.max}</b>. Hoje seu titular é {s.sai}, que rende {s.base} de {s.pos}.
              </>
            ) : (
              <>
                De {s.pos}, rende <b className="text-success-400">{s.rende}</b>. {s.sai} rende {s.base}.
              </>
            )}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-400">
            <span>{s.clube_id ? <>Cerca de <b className="text-slate-200">{moeda(s.preco)}</b></> : <b className="text-slate-200">Sem custo de compra</b>}</span>
            <span>Salário {moeda(s.salario)}/mês</span>
            {vontade && <span className={cor}>{vontade}</span>}
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-500">›</span>
      </button>
    </li>
  )
}

const buscar = () => supabase.rpc('scout_sugestoes')

// Mercado > Sugestões (?ver=negociar abre a segunda parte): quem contratar e quem negociar.
// aoContratarScout: abre a aba da comissão técnica
export default function SugestoesScout({ aoContratarScout, ...props }) {
  const [params, setParams] = useSearchParams()
  const ver = params.get('ver') === 'negociar' ? 'negociar' : 'contratar'
  const semScout = (
    <Vazio>
      Seu clube está sem scout, e é ele quem avalia os jogadores.
      <button type="button" onClick={aoContratarScout} className="mx-auto mt-3 block min-h-11 rounded-lg border border-emerald-400/60 px-4 text-sm font-semibold text-emerald-400">
        Contratar um scout
      </button>
    </Vazio>
  )
  return (
    <>
      <Tabs
        opcoes={[
          ['contratar', 'Quem contratar'],
          ['negociar', 'Quem negociar'],
        ]}
        ativa={ver}
        aoMudar={(novo) =>
          setParams(
            (atual) => {
              const p = new URLSearchParams(atual)
              p.set('ver', novo)
              return p
            },
            { replace: true },
          )
        }
      />
      {ver === 'negociar' ? <QuemNegociar semScout={semScout} aoAtualizarBase={props.aoAtualizarBase} /> : <QuemContratar semScout={semScout} {...props} />}
    </>
  )
}

// O scout compara o mercado com os titulares do meu clube (RPC scout_sugestoes)
function QuemContratar({ meuClube, porId, parametros, mercadoAberto, emprestados, aoAtualizarBase, semScout }) {
  const [aberta, setAberta] = useState(null)
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { guardar: 'sugestoes' })
  const fechar = useCallback(() => setAberta(null), [])

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados?.ativo) return <Vazio>As sugestões não estão disponíveis agora.</Vazio>
  if (dados.sem) return semScout

  return (
    <>
      <p className="text-sm text-slate-400">
        <b className="text-slate-200">{dados.scout}</b> comparou o mercado com o seu time. Toque num jogador para ver a ficha e fazer proposta.
      </p>
      <PerfilScout regiao={dados.regiao} estilo={dados.estilo} className="mt-2" />
      {dados.lista.length === 0 && <Vazio>Nenhuma sugestão que caiba no seu caixa agora.</Vazio>}
      {GRUPOS.map(([grupo, titulo, texto]) => {
        const lista = dados.lista.filter((s) => s.grupo === grupo)
        if (lista.length === 0) return null
        return (
          <section key={grupo}>
            <SectionTitle className="mt-5 mb-1">{titulo}</SectionTitle>
            <p className="mb-2 text-xs text-slate-500">{texto}</p>
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
              {lista.map((s) => (
                <Sugestao key={s.id} s={s} clube={porId.get(s.clube_id)} aoAbrir={() => setAberta(s)} />
              ))}
            </ul>
          </section>
        )
      })}

      {aberta && (
        <FichaDaDisputa
          key={aberta.id}
          jogadorId={aberta.id}
          nome={aberta.nome}
          porId={porId}
          meuClube={meuClube}
          mercadoAberto={mercadoAberto}
          parametros={parametros}
          emprestados={emprestados}
          aoFechar={fechar}
          aoConcluir={() => {
            fechar()
            recarregar()
            aoAtualizarBase()
          }}
        />
      )}
    </>
  )
}
