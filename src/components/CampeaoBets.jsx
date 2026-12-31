import { useCallback, useState } from 'react'
import { usePalpites } from '../contexts/palpites.js'
import { useAcao } from '../hooks/useAcao.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { numeroOdd } from '../lib/apostas.js'
import { buscarCopas, ehPreChampions } from '../lib/copas.js'
import { exigir } from '../lib/dados.js'
import { qtdRake } from '../lib/formato.js'
import { avisoDaAposta, EVENTO_CARTEIRA, lerRake } from '../lib/rake.js'
import { nomeCurto, nomeDaSerie } from '../lib/superligas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Escudo from './Escudo.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import TetoDoPremio from './TetoDoPremio.jsx'

async function buscarCopasAbertas() {
  const [temporada] = exigir(await supabase.from('temporadas').select('id').eq('ativa', true).limit(1))
  return { data: temporada ? (await buscarCopas(temporada.id)).filter((c) => !c.finalizada && !ehPreChampions(c.codigo)) : [] }
}

const FECHADO = {
  fechado: 'As apostas abrem quando sair o mata-mata.',
  decidido: 'O título está praticamente decidido: apostas encerradas.',
}

function Cupom({ clube, odd, mercado, regras, aoFechar, aoApostar }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState('1')
  const valor = lerRake(texto)
  const aviso = avisoDaAposta(regras, valor)
  const premio = valor ? Math.min(valor * odd, Math.max(Number(regras.premio_max), valor)) : 0

  function enviar(e) {
    e.preventDefault()
    if (aviso) return
    executar('apostar_campeao', { p_alvo: mercado.alvo, p_clube: clube.id, p_odd: odd, p_valor: valor }, (r) => `Aposta feita! Se ele for campeão, você recebe ${qtdRake(r.premio)} rake.`, () => {
      window.dispatchEvent(new Event(EVENTO_CARTEIRA))
      aoApostar()
    })
  }
  return (
    <FolhaInferior titulo="Quem vai ser campeão" aoFechar={aoFechar}>
      <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Escudo id={clube.id} className="size-8" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{clube.nome}</p>
          <p className="truncate text-xs text-slate-400">Campeão: {mercado.nome}</p>
        </div>
        <b className="tabular-nums">{numeroOdd(odd)}</b>
      </div>
      <form onSubmit={enviar} className="space-y-3">
        <label className="block text-sm font-medium">
          Quanto apostar, em rake (você tem {qtdRake(regras.saldo)})
          <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400" />
        </label>
        <p aria-live="polite" className="text-sm">
          {aviso ? <span className="text-amber-300">{aviso}</span> : <>Se ele for campeão, recebe <b className="text-success-400">{qtdRake(Math.round(premio * 100) / 100)} rake</b></>}
        </p>
        <TetoDoPremio valor={valor} odd={odd} regras={regras} aoUsar={setTexto} />
        <button type="submit" disabled={ocupado || Boolean(aviso)} className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40">
          {ocupado ? 'Aguarde…' : 'Confirmar aposta'}
        </button>
        <p className="text-xs text-slate-500">Só paga no fim do campeonato. Não dá para cancelar. Rake é fictício.</p>
      </form>
    </FolhaInferior>
  )
}

function Mercado({ alvo, nomes, meuClubeId, regras }) {
  const { apostou } = usePalpites()
  const [escolhido, setEscolhido] = useState(null)
  const buscar = useCallback(async () => ({ data: exigir(await supabase.rpc('odds_campeao', { p_alvo: alvo })) }), [alvo])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (!dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados.aberto) return <Vazio>{FECHADO[dados.motivo] ?? 'Apostas fechadas.'}</Vazio>
  const nome = (id) => nomes.get(id)?.nome ?? '—'
  return (
    <>
      {dados.so && <p className="mb-2 text-xs text-amber-300">Seu clube disputa este campeonato: só dá para apostar nele.</p>}
      <ul className="space-y-1.5 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
        {dados.clubes.map((c) => (
          <li key={c.id} className={`flex items-center gap-2 rounded-xl border py-1.5 pr-1.5 pl-3 ${c.id === meuClubeId ? 'border-sky-700 bg-sky-950/60' : 'border-slate-800 bg-slate-900'}`}>
            <Escudo id={c.id} className="size-6" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{nome(c.id)}</span>
            <button type="button" disabled={Boolean(dados.so) && dados.so !== c.id} onClick={() => setEscolhido(c)} aria-label={`Apostar em ${nome(c.id)}, odd ${numeroOdd(c.odd)}`} className="min-h-11 min-w-20 rounded-lg border border-slate-700 px-3 text-sm font-bold tabular-nums disabled:opacity-50">
              {numeroOdd(c.odd)}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Quem não aparece quase não tem mais chance de título.</p>
      {escolhido && (
        <Cupom
          clube={{ id: escolhido.id, nome: nome(escolhido.id) }}
          odd={Number(escolhido.odd)}
          mercado={dados}
          regras={regras}
          aoFechar={() => setEscolhido(null)}
          aoApostar={() => {
            setEscolhido(null)
            apostou()
          }}
        />
      )}
    </>
  )
}

// Bets > Campeão: escolhe o campeonato e o clube (RPCs odds_campeao e apostar_campeao). alvo: 'L<superliga>-<série>' ou 'C<copa>'
export default function CampeaoBets({ nomes, meuClubeId, regras }) {
  const { superligas } = useSuperligas()
  const copas = useConsulta(buscarCopasAbertas).dados ?? []
  const meu = nomes.get(meuClubeId)
  const [escolha, setEscolha] = useState(null)
  const alvo = escolha ?? (meu?.superliga_id && meu?.nivel ? `L${meu.superliga_id}-${meu.nivel}` : superligas[0] && `L${superligas[0].id}-1`)
  return (
    <>
      <label className="mb-3 block text-sm font-medium">
        Campeonato
        <select value={alvo ?? ''} onChange={(e) => setEscolha(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base">
          {copas.length > 0 && (
            <optgroup label="Copas">
              {copas.map((c) => <option key={c.id} value={`C${c.id}`}>{c.nome}</option>)}
            </optgroup>
          )}
          {superligas.map((s) => (
            <optgroup key={s.id} label={nomeCurto(s)}>
              {[1, 2, 3].map((n) => <option key={n} value={`L${s.id}-${n}`}>{nomeCurto(s)} · {nomeDaSerie(n)}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      {alvo && <Mercado key={alvo} alvo={alvo} nomes={nomes} meuClubeId={meuClubeId} regras={regras} />}
    </>
  )
}
