import { useCallback, useMemo, useState } from 'react'
import { numeroCamisa } from '../lib/camisa.js'
import { buscarEscalacaoDoClube } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import EditorEscalacao from './EditorEscalacao.jsx'
import { Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import Gramado from './Gramado.jsx'
import PosBadge from './PosBadge.jsx'
import ResumoJogador from './ResumoJogador.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Skeleton from './ui/Skeleton.jsx'

function Esqueleto() {
  return (
    <div role="status" aria-label="Carregando escalação" className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mx-auto aspect-[100/118] w-full max-w-md rounded-xl sm:aspect-[100/130]" />
    </div>
  )
}

// Campo com a escalação titular do clube (traz o próprio título) + reservas, que abrem no toque.
// clubeId: clube a mostrar; fora: Map/Set (com .has(jogadorId)) de indisponíveis, opcional;
// podeEditar: o dono vê "Mudar escalação" (EditorEscalacao); energias: Map de useEnergiaElenco, opcional;
// versao: qualquer valor que, ao mudar, recarrega os dados (ex.: escalação refeita).
export default function CampoEscalacao({ clubeId, fora, versao, energias, podeEditar = false }) {
  const [editando, setEditando] = useState(false)
  const [aberto, setAberto] = useState(null)
  const [verReservas, setVerReservas] = useState(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const buscar = useCallback(async () => ({ data: await buscarEscalacaoDoClube(clubeId) }), [clubeId, versao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const fechar = useCallback(() => setAberto(null), [])

  const pronto = useMemo(() => {
    if (!dados) return null
    const titulares = dados.titulares.filter((t) => t.jogador)
    // Elenco para numerar = elenco ativo + qualquer titular que não esteja nele
    const ids = new Set(dados.elenco.map((j) => j.id))
    const todos = [...dados.elenco, ...titulares.map((t) => t.jogador).filter((j) => !ids.has(j.id))]
    const numeros = numeroCamisa(todos)
    const completo = dados.titulares.length === 11 && titulares.length === 11
    const noCampo = completo ? posicionarTitulares(dados.formacao, titulares) : []
    const idsTitulares = new Set(titulares.map((t) => t.jogador_id))
    const reservas = dados.elenco.filter((j) => !idsTitulares.has(j.id))
    return { completo, noCampo, numeros, reservas, todos }
  }, [dados])

  if (carregando && !dados) return <Esqueleto />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!pronto) return null

  if (!pronto.completo) {
    return <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center text-sm text-slate-400">Escalação não definida</p>
  }

  if (editando) {
    return (
      <EditorEscalacao
        clubeId={clubeId}
        elenco={dados.elenco}
        titulares={dados.titulares}
        numeros={pronto.numeros}
        fora={fora}
        energias={energias}
        aoFechar={(mudou) => {
          setEditando(false)
          if (mudou) recarregar()
        }}
      />
    )
  }

  const titularAberto = aberto ? pronto.noCampo.find((t) => t.jogador_id === aberto) : null
  const jogadorAberto = aberto ? pronto.todos.find((j) => j.id === aberto) : null

  return (
    <div>
      <SectionTitle as="h3" className="mb-2" direita={<span className="text-sm font-bold text-emerald-400">{dados.formacao ?? '—'}</span>}>Escalação</SectionTitle>
      <Gramado noCampo={pronto.noCampo} numeros={pronto.numeros} fora={fora} energias={energias} aoTocar={(t) => setAberto(t.jogador_id)} />

      {podeEditar && (
        <>
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="mt-3 min-h-11 w-full rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950"
          >
            Mudar escalação
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            {dados.auto
              ? 'Automática: o sistema escolhe a formação e os 11 antes de cada jogo.'
              : 'Escalação sua. Se alguém se machucar ou for suspenso, entra um reserva até ele voltar.'}
          </p>
        </>
      )}

      {pronto.noCampo.some((t) => t.perda > 0) && (
        <p className="mt-2 text-center text-xs text-slate-500">
          <span className="font-semibold text-amber-300">▼</span> fora da posição de origem: a nota já aparece com o desconto. Toque no jogador para ver.
        </p>
      )}

      {pronto.reservas.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setVerReservas((v) => !v)}
            aria-expanded={verReservas}
            className="mt-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300"
          >
            Reservas ({pronto.reservas.length})
            <span aria-hidden="true" className="text-slate-500">{verReservas ? '▲' : '▼'}</span>
          </button>
          {verReservas && <ul className="mt-2 grid grid-cols-2 gap-2">
            {pronto.reservas.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => setAberto(j.id)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-left"
                >
                  <span className="w-6 shrink-0 text-center text-sm font-bold text-slate-300 tabular-nums">{pronto.numeros.get(j.id)}</span>
                  <PosBadge pos={j.posicao} />
                  <BandeiraJogador id={j.id} />
                  <span className="min-w-0 flex-1 truncate text-xs">{nomeCurto(j.nome)}</span>
                </button>
              </li>
            ))}
          </ul>}
        </>
      )}

      {jogadorAberto && (
        <FolhaInferior
          titulo={`${pronto.numeros.get(jogadorAberto.id)} · ${jogadorAberto.nome}`}
          icone={<BandeiraJogador id={jogadorAberto.id} className="mr-2" />}
          aoFechar={fechar}
          centro
          larga
        >
          <ResumoJogador key={jogadorAberto.id} jogador={jogadorAberto} posicaoNoTime={titularAberto?.posicao_slot} perda={titularAberto?.perda} />
        </FolhaInferior>
      )}
    </div>
  )
}
