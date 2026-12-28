import { FileText, Gauge, History, User } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { posicionarLivre } from '../lib/campoLivre.js'
import { numeroCamisa } from '../lib/camisa.js'
import { buscarEscalacaoDoClube } from '../lib/escalacao.js'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import BotoesPequenos from './BotoesPequenos.jsx'
import { BarraEnergia } from './Energia.jsx'
import EditorEscalacao from './EditorEscalacao.jsx'
import { Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import Gramado from './Gramado.jsx'
import MediasDoTime from './MediasDoTime.jsx'
import MenuDoJogador from './MenuDoJogador.jsx'
import PosBadge from './PosBadge.jsx'
import ResumoJogador from './ResumoJogador.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Skeleton from './ui/Skeleton.jsx'

function Esqueleto() {
  return (
    <div role="status" aria-label="Carregando escalação" className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mx-auto aspect-[100/124] w-full max-w-md rounded-xl sm:aspect-[100/130]" />
    </div>
  )
}

// Campo de um clube que não é do usuário: só consulta
function Consulta({ dados, numeros, todos, fora, energias }) {
  const [menu, setMenu] = useState(null) // titular com o menu aberto
  const [ficha, setFicha] = useState(null) // { id, aba }
  const [verReservas, setVerReservas] = useState(false)
  const fecharFicha = useCallback(() => setFicha(null), [])
  const fecharMenu = useCallback(() => setMenu(null), [])

  const noCampo = dados.campo ? posicionarLivre(dados.campo, dados.titulares) : posicionarTitulares(dados.formacao, dados.titulares)
  const idsTitulares = new Set(dados.titulares.map((t) => t.jogador_id))
  const reservas = dados.elenco.filter((j) => !idsTitulares.has(j.id))
  const jogador = ficha ? todos.find((j) => j.id === ficha.id) : null
  const titular = ficha ? dados.titulares.find((t) => t.jogador_id === ficha.id) : null
  const abrir = (aba) => () => {
    setFicha({ id: menu.jogador_id, aba })
    setMenu(null)
  }

  return (
    <div>
      <SectionTitle as="h3" className="mb-2" direita={<span className="text-sm font-bold text-emerald-400">{dados.formacao ?? '—'}</span>}>Escalação</SectionTitle>
      <MediasDoTime titulares={dados.titulares} reservas={reservas} />
      <Gramado noCampo={noCampo} numeros={numeros} fora={fora} energias={energias} aoTocar={setMenu}>
        {menu && (
          <MenuDoJogador
            titular={menu}
            aoFechar={fecharMenu}
            opcoes={[
              { chave: 'geral', rotulo: 'Geral', Icone: User, aoEscolher: abrir('geral') },
              { chave: 'caracteristicas', rotulo: 'Qualidades', Icone: Gauge, aoEscolher: abrir('caracteristicas') },
              { chave: 'contrato', rotulo: 'Contrato', Icone: FileText, aoEscolher: abrir('contrato') },
              { chave: 'historico', rotulo: 'Histórico', Icone: History, aoEscolher: abrir('historico') },
            ]}
          />
        )}
      </Gramado>
      {noCampo.some((t) => t.perda > 0) && (
        <p className="mt-2 text-center text-xs text-slate-500">
          <span className="font-semibold text-amber-300">▼</span> rende menos nesse lugar do que na posição dele: a nota já aparece com o desconto.
        </p>
      )}

      {reservas.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setVerReservas((v) => !v)}
            aria-expanded={verReservas}
            className="mt-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-bold text-slate-300"
          >
            Reservas ({reservas.length})
            <span aria-hidden="true" className="text-slate-500">{verReservas ? '▲' : '▼'}</span>
          </button>
          {verReservas && (
            <ul className="mt-2 grid grid-cols-2 gap-2">
              {reservas.map((j) => (
                <li key={j.id}>
                  <button
                    type="button"
                    onClick={() => setFicha({ id: j.id, aba: 'geral' })}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-left"
                  >
                    <span className="w-6 shrink-0 text-center text-sm font-bold text-slate-300 tabular-nums">{numeros.get(j.id)}</span>
                    <PosBadge pos={j.posicao} />
                    <BandeiraJogador id={j.id} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs">{nomeCurto(j.nome)}</span>
                      <BarraEnergia valor={energias?.get(j.id)?.energia} className="mt-1 h-1 w-full max-w-20" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {jogador && (
        <FolhaInferior titulo={`${numeros.get(jogador.id)} · ${jogador.nome}`} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={fecharFicha} centro larga>
          <ResumoJogador key={jogador.id} jogador={jogador} abaInicial={ficha.aba} posicaoNoTime={titular?.posicao_slot} perda={titular?.perda} />
        </FolhaInferior>
      )}
    </div>
  )
}

// Campo com a escalação titular do clube (traz o próprio título) + reservas.
// clubeId: clube a mostrar; fora: Map (jogador_id) de indisponíveis, opcional; energias: Map de useEnergiaElenco, opcional;
// podeEditar: o dono muda formação e jogadores direto no campo (EditorEscalacao); aoRenovar(jogador_id): abre a renovação;
// atalhos: botões pequenos da tela do dono, que ficam junto dos do time; urgentes: avisos para a barrinha; humores: Map para a carinha dos reservas;
// versao: qualquer valor que, ao mudar, recarrega os dados (ex.: escalação refeita).
export default function CampoEscalacao({ clubeId, fora, versao, energias, podeEditar = false, aoRenovar, atalhos, urgentes, humores }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const buscar = useCallback(async () => ({ data: await buscarEscalacaoDoClube(clubeId, podeEditar) }), [clubeId, versao, podeEditar])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  const pronto = useMemo(() => {
    if (!dados) return null
    const ids = new Set(dados.elenco.map((j) => j.id))
    // Elenco para numerar = elenco ativo + qualquer titular que não esteja nele
    const todos = [...dados.elenco, ...dados.titulares.map((t) => t.jogador).filter((j) => j && !ids.has(j.id))]
    return { completo: dados.titulares.length === 11 && dados.titulares.every((t) => t.jogador), todos, numeros: numeroCamisa(todos) }
  }, [dados])

  if (carregando && !dados) return <Esqueleto />
  if (erro && !dados) return <Erro erro={erro} aoTentar={recarregar} />
  if (!pronto) return null
  if (!pronto.completo) {
    return (
      <>
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-center text-sm text-slate-400">Escalação não definida</p>
        {atalhos && <BotoesPequenos className="mt-2" rotulo="Ajustes do clube" itens={atalhos} />}
      </>
    )
  }

  if (podeEditar && dados.edicao) {
    const { edicao, titulares } = dados
    // Muda quando a escalação gravada muda: o editor recomeça a partir dela
    const gravada = JSON.stringify([edicao.auto, edicao.poupar, edicao.campo, edicao.plano, titulares.map((t) => [t.jogador_id, t.posicao_slot])])
    return (
      <EditorEscalacao
        key={gravada}
        clubeId={clubeId}
        base={edicao}
        elenco={dados.elenco}
        titulares={titulares}
        numeros={pronto.numeros}
        fora={fora}
        energias={energias}
        aoGravar={recarregar}
        aoRenovar={aoRenovar}
        atalhos={atalhos}
        urgentes={urgentes}
        humores={humores}
      />
    )
  }
  return <Consulta dados={dados} numeros={pronto.numeros} todos={pronto.todos} fora={fora} energias={energias} />
}
