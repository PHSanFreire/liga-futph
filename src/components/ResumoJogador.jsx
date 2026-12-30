import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { data, moeda } from '../lib/formato.js'
import { nomeDaPosicao } from '../lib/posicao.js'
import { exigir } from '../lib/dados.js'
import { textoDaNota, textoDoPremio } from '../lib/premios.js'
import { supabase } from '../lib/supabase.js'
import { buscarSuperligas } from '../lib/superligas.js'
import { useConsulta } from '../lib/useConsulta.js'
import AvisoAposentadoria from './AvisoAposentadoria.jsx'
import AvisoFora from './AvisoFora.jsx'
import Atributos from './Atributos.jsx'
import { BandeiraClube } from './Bandeira.jsx'
import BotaoNegociar from './BotaoNegociar.jsx'
import Energia from './Energia.jsx'
import { Carregando, Erro } from './Estado.jsx'
import OndeRende from './OndeRende.jsx'
import OpiniaoComissao from './OpiniaoComissao.jsx'
import PosBadge from './PosBadge.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'
import Idade from './Idade.jsx'

const TITULO = 'mb-2'
const caixa = 'rounded-xl border border-slate-800 bg-slate-900 p-3'

function Linha({ rotulo, children }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="shrink-0 text-slate-400">{rotulo}</span>
      <span className="min-w-0 text-right font-medium">{children}</span>
    </div>
  )
}

function Numero({ rotulo, children }) {
  return (
    <span className="min-w-0 text-center">
      <span className="font-display block text-xl leading-tight font-bold tabular-nums">{children}</span>
      <span className="block text-[11px] text-slate-500">{rotulo}</span>
    </span>
  )
}

function Contrato({ ficha }) {
  const { jogador, atual, base } = ficha
  const emprestado = atual?.tipo === 'emprestimo'
  return (
    <section>
      <SectionTitle className={TITULO}>Contrato e valor</SectionTitle>
      <div className={`${caixa} space-y-1.5`}>
        <Linha rotulo="Valor de mercado">{moeda(jogador.valor)}</Linha>
        {base ? (
          <Linha rotulo="Categoria de base">{base.clube}</Linha>
        ) : atual ? (
          <>
            <Linha rotulo={emprestado ? 'Emprestado a' : 'Clube'}>{atual.clube}</Linha>
            {emprestado && atual.clube_dono && <Linha rotulo="Clube dono">{atual.clube_dono}</Linha>}
            <Linha rotulo="Salário">{moeda(atual.salario_mensal)}/mês</Linha>
            <Linha rotulo="Contrato até">{data(atual.fim)}</Linha>
            {emprestado && atual.opcao_compra != null && <Linha rotulo={atual.compra_obrigatoria ? 'Compra obrigatória' : 'Opção de compra'}>{moeda(atual.opcao_compra)}</Linha>}
            {atual.multa_rescisoria != null && <Linha rotulo="Multa rescisória">{moeda(atual.multa_rescisoria)}</Linha>}
          </>
        ) : (
          <Linha rotulo="Situação">Agente livre</Linha>
        )}
        {jogador.data_nascimento && <Linha rotulo="Nascimento">{data(jogador.data_nascimento)}</Linha>}
      </div>
    </section>
  )
}

function Temporada({ participacao, carreira }) {
  const atual = carreira.temporadas[0]
  // A linha mais nova da carreira só é a temporada atual se o jogador já entrou em campo nela
  const gols = participacao.jogos > 0 ? (atual?.gols ?? 0) : 0
  const assistencias = participacao.jogos > 0 ? (atual?.assistencias ?? 0) : 0
  return (
    <section>
      <SectionTitle className={TITULO}>Nesta temporada</SectionTitle>
      <div className={`${caixa} grid grid-cols-3 gap-x-1 gap-y-3 min-[420px]:grid-cols-6`}>
        <Numero rotulo="nota média">{textoDaNota(participacao.jogos > 0 ? atual?.media : null)}</Numero>
        <Numero rotulo="jogos">{participacao.jogos}</Numero>
        <Numero rotulo="titular">{participacao.titular}</Numero>
        <Numero rotulo="gols">{gols}</Numero>
        <Numero rotulo="assist.">{assistencias}</Numero>
        <Numero rotulo="minutos">{Number(participacao.minutos).toLocaleString('pt-BR')}</Numero>
      </div>
    </section>
  )
}

function Carreira({ carreira }) {
  const soma = (campo) => carreira.temporadas.reduce((t, l) => t + Number(l[campo]), 0)
  // Média da carreira: cada temporada pesa pelos minutos jogados
  const comMedia = carreira.temporadas.filter((l) => l.media != null && l.minutos > 0)
  const minutosComMedia = comMedia.reduce((t, l) => t + Number(l.minutos), 0)
  const mediaGeral = minutosComMedia > 0 ? comMedia.reduce((t, l) => t + Number(l.media) * Number(l.minutos), 0) / minutosComMedia : null
  const celula = 'py-1.5 text-center tabular-nums'
  return (
    <section>
      <SectionTitle className={TITULO}>Carreira na liga</SectionTitle>
      <div className={caixa}>
        {carreira.temporadas.length === 0 ? (
          <p className="text-xs text-slate-500">Ainda não entrou em campo. Os números aparecem depois do primeiro jogo.</p>
        ) : (
          <table className="w-full table-fixed text-xs">
            <thead className="text-slate-500">
              <tr>
                <th className="pb-1 text-left font-medium">Temporada</th>
                <th className="w-10 pb-1 font-medium">Jogos</th>
                <th className="w-12 pb-1 font-medium">Min.</th>
                <th className="w-9 pb-1 font-medium">Gols</th>
                <th className="w-11 pb-1 font-medium">Assist.</th>
                <th className="w-11 pb-1 font-medium">Média</th>
              </tr>
            </thead>
            <tbody>
              {carreira.temporadas.map((l) => (
                <tr key={l.id} className="border-t border-slate-800">
                  <td className="py-1.5 pr-2">
                    <span className="block truncate font-medium">{l.nome}</span>
                    {l.clubes && <span className="block truncate text-slate-500">{l.clubes}</span>}
                  </td>
                  <td className={celula}>{l.jogos}</td>
                  <td className={celula}>{Number(l.minutos).toLocaleString('pt-BR')}</td>
                  <td className={celula}>{l.gols}</td>
                  <td className={celula}>{l.assistencias}</td>
                  <td className={`${celula} font-semibold`}>{textoDaNota(l.media)}</td>
                </tr>
              ))}
              {carreira.temporadas.length > 1 && (
                <tr className="border-t border-slate-700 font-bold">
                  <td className="py-1.5">{carreira.temporadas.length} temporadas</td>
                  <td className={celula}>{soma('jogos')}</td>
                  <td className={celula}>{soma('minutos').toLocaleString('pt-BR')}</td>
                  <td className={celula}>{soma('gols')}</td>
                  <td className={celula}>{soma('assistencias')}</td>
                  <td className={celula}>{textoDaNota(mediaGeral)}</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
          <Linha rotulo="Cartões">
            {carreira.amarelos} {carreira.amarelos === 1 ? 'amarelo' : 'amarelos'} · {carreira.vermelhos} {carreira.vermelhos === 1 ? 'vermelho' : 'vermelhos'}
          </Linha>
          {carreira.evolucao.length > 0 && (
            <Linha rotulo="Última evolução">
              {carreira.evolucao[0].antes} → {carreira.evolucao[0].depois}
            </Linha>
          )}
        </div>
      </div>
    </section>
  )
}

function Titulos({ titulos }) {
  return (
    <section>
      <SectionTitle className={TITULO}>Títulos ({titulos.length})</SectionTitle>
      <div className={caixa}>
        {titulos.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhum título ainda. Conta quando ele joga pelo clube campeão.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {titulos.map((t) => (
              <li key={`${t.temporada}-${t.titulo}`} className="flex items-center gap-2">
                <span aria-hidden="true">🏆</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{t.titulo}</span>
                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <BandeiraClube id={t.clube_id} />
                    {t.clube} · {t.temporada}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function PremiosDoJogador({ premios, superligas }) {
  if (!premios?.length) return null
  return (
    <section>
      <SectionTitle className={TITULO}>Prêmios individuais ({premios.length})</SectionTitle>
      <ul className={`${caixa} space-y-2 text-sm`}>
        {premios.map((p) => (
          <li key={`${p.temporada}-${p.tipo}-${p.copa ?? p.nivel ?? p.pos}`} className="flex items-center gap-2">
            <span aria-hidden="true">🏅</span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{textoDoPremio(p, superligas)}</span>
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <BandeiraClube id={p.clube_id} />
                {p.clube} · {p.temporada} · média {textoDaNota(p.media)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Transferencias({ movimentos }) {
  if (movimentos.length === 0) return null
  return (
    <section>
      <SectionTitle className={TITULO}>Transferências</SectionTitle>
      <ul className={`${caixa} space-y-1.5 text-xs`}>
        {movimentos.slice(0, 4).map((m, i) => (
          <li key={`${m.data_liga}-${i}`} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {m.de ?? 'Agente livre'} → {m.para ?? '—'}
            </span>
            <span className="shrink-0 text-slate-400 tabular-nums">{moeda(m.valor)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const ABAS = [
  ['geral', 'Geral'],
  ['caracteristicas', 'Características'],
  ['contrato', 'Contrato'],
  ['historico', 'Histórico'],
]

function Cabecalho({ jogador, outras, energia, posicaoNoTime, perda }) {
  const adaptado = posicaoNoTime && posicaoNoTime !== jogador.posicao
  return (
    <div className="flex items-center gap-3">
      <NotaBadge nota={jogador.nota} className="size-14 text-2xl" />
      <div className="min-w-0 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <PosBadge pos={jogador.posicao} />
          <span className="font-medium">{nomeDaPosicao(jogador.posicao)}</span>
          <Idade idade={jogador.idade} posicao={jogador.posicao} />
        </p>
        {outras?.length > 0 && (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            Também joga de
            {outras.map((p) => (
              <PosBadge key={p} pos={p} />
            ))}
          </p>
        )}
        <Energia valor={energia} className="mt-1 text-xs text-slate-400" />
        {adaptado && (
          <p className="mt-1 text-xs text-slate-400">
            Neste time joga de {nomeDaPosicao(posicaoNoTime).toLowerCase()}
            {perda > 0 ? (
              <span className="font-semibold text-amber-300">
                {' '}
                e rende {perda} {perda === 1 ? 'ponto' : 'pontos'} a menos
              </span>
            ) : (
              ' com a nota cheia'
            )}
            .
          </p>
        )}
      </div>
    </div>
  )
}

// Resumo do jogador, para abrir numa janela (ao tocar nele no campo ou na reserva).
// jogador: linha do elenco, com atributos. posicaoNoTime e perda: quando está escalado.
// abaInicial: 'geral' | 'caracteristicas' | 'contrato' | 'historico'. acoes: botões extras no topo (dono do clube).
// children: avisos e botões entre o cabeçalho e a opinião da comissão.
// aoRenovar: se informado, mostra "Renovar contrato" na aba Contrato.
export default function ResumoJogador({ jogador, posicaoNoTime, perda = 0, abaInicial = 'geral', acoes, aoRenovar, children }) {
  const [aba, setAba] = useState(abaInicial)
  const buscar = useCallback(async () => {
    const [ficha, participacao, carreira, superligas] = await Promise.all([
      supabase.rpc('historico_jogador', { p_jogador: jogador.id }).then(exigir),
      supabase.rpc('jogador_participacao', { p_jogador: jogador.id }).then(exigir),
      supabase.rpc('carreira_jogador', { p_jogador: jogador.id }).then(exigir),
      buscarSuperligas().catch(() => []),
    ])
    return { data: { ficha, participacao, carreira, superligas } }
  }, [jogador.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  // Titular que já saiu do elenco vem sem clube: espera a ficha. Na base não se negocia
  const clubeId = jogador.clube_id ?? (dados && !dados.ficha.base ? (dados.ficha.atual?.clube_id ?? null) : undefined)

  const qualidades = (
    <section>
      <SectionTitle className={TITULO}>Qualidades</SectionTitle>
      <div className={caixa}>
        <Atributos jogador={jogador} />
      </div>
    </section>
  )
  const espera = carregando ? <Carregando /> : erro ? <Erro erro={erro} aoTentar={recarregar} /> : null
  const rende = dados && (
    <OndeRende
      titulo={<SectionTitle className={TITULO}>Quanto rende em cada posição</SectionTitle>}
      jogador={{ ...jogador, ...dados.ficha.jogador }}
      className={caixa}
    />
  )
  const temporada = dados && <Temporada participacao={dados.participacao} carreira={dados.carreira} />
  const contrato = dados && (
    <>
      <Contrato ficha={dados.ficha} />
      {aoRenovar && dados.ficha.atual && dados.ficha.atual.tipo !== 'emprestimo' && (
        <button type="button" onClick={aoRenovar} className="min-h-11 w-full rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950">
          Renovar contrato
        </button>
      )}
    </>
  )
  const historico = dados && (
    <>
      <Carreira carreira={dados.carreira} />
      <PremiosDoJogador premios={dados.carreira.premios} superligas={dados.superligas} />
      <Titulos titulos={dados.carreira.titulos} />
      <Transferencias movimentos={dados.ficha.movimentos ?? []} />
    </>
  )

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Cabecalho jogador={jogador} outras={dados?.carreira.posicoes} energia={dados?.participacao.energia} posicaoNoTime={posicaoNoTime} perda={perda} />
        {acoes}
        <BotaoNegociar jogadorId={jogador.id} nome={jogador.nome} clubeId={clubeId} className="max-sm:w-full" />
      </div>
      <AvisoFora jogadorId={jogador.id} className="mb-4" />
      <AvisoAposentadoria jogadorId={jogador.id} className="mb-4" />
      {children}
      <OpiniaoComissao jogadorId={jogador.id} energia={dados?.participacao.energia} className="mb-4" />
      <Tabs opcoes={ABAS} ativa={aba} aoMudar={setAba} className="mb-4" />
      {aba === 'geral' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0 space-y-5">
            {rende}
            {qualidades}
            {contrato}
          </div>
          <div className="min-w-0 space-y-5">
            {espera}
            {temporada}
            {historico}
          </div>
        </div>
      )}
      {aba === 'caracteristicas' && (
        <div className="space-y-5">
          {espera}
          {rende}
          {qualidades}
          {temporada}
        </div>
      )}
      {aba === 'contrato' && <div className="space-y-4">{espera ?? contrato}</div>}
      {aba === 'historico' && <div className="space-y-5">{espera ?? historico}</div>}
      <Link to={`/jogadores?jogador=${jogador.id}`} className="mt-5 flex min-h-11 items-center justify-center rounded-lg border border-slate-700 text-sm font-medium text-emerald-400">
        Ver ficha completa →
      </Link>
    </div>
  )
}
