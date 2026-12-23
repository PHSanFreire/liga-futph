import { BandeiraJogador } from './Bandeira.jsx'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Atributos from './Atributos.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import PosBadge from './PosBadge.jsx'

const MINIMO_LETRAS = 2
const ATRASO_MS = 300

const estiloPor = {
  máquina: 'bg-violet-950 text-violet-300',
  leilão: 'bg-amber-950 text-amber-300',
  proposta: 'bg-sky-950 text-sky-300',
}

function Linha({ rotulo, children }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-400">{rotulo}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}

function Clube({ id, nome }) {
  if (id == null) return nome
  return <Link to={`/clubes/${id}`} className="text-emerald-400">{nome}</Link>
}

function Lesao({ l }) {
  const jogos = Number(l.jogos)
  return (
    <>
      {data(l.data)} · fora por {jogos} {jogos === 1 ? 'jogo' : 'jogos'}
      {l.clube && (
        <>
          {' · '}
          <Clube id={l.clube_id} nome={l.clube} />
        </>
      )}
    </>
  )
}

function Historico({ jogadorId, aoVoltar }) {
  const buscar = useCallback(() => supabase.rpc('historico_jogador', { p_jogador: jogadorId }), [jogadorId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  const voltar = (
    <button type="button" onClick={aoVoltar} className="mb-3 min-h-11 text-sm text-slate-400">
      ← Voltar à busca
    </button>
  )

  if (carregando) return <>{voltar}<Carregando /></>
  if (!dados) return <>{voltar}<Erro erro={erro} aoTentar={recarregar} /></>

  const { jogador, atual, base, movimentos = [], lesoes = [], gols = 0 } = dados
  if (!jogador) return <>{voltar}<Vazio>Jogador não encontrado.</Vazio></>
  const emprestado = atual?.tipo === 'emprestimo'

  return (
    <>
      {voltar}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-xl font-semibold">
          <BandeiraJogador id={jogador.id ?? jogador.jogador_id} className="mr-2" />
          {jogador.nome}
        </h2>
        <p className="text-sm text-slate-400">
          <PosBadge pos={jogador.posicao} className="mr-1.5" />Nota {jogador.nota} · Valor {moeda(jogador.valor)}
        </p>
        {jogador.idade != null && (
          <p className="mt-1 text-sm text-slate-400">
            {jogador.idade} anos{jogador.data_nascimento && ` · nascido em ${data(jogador.data_nascimento)}`}
          </p>
        )}

        <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
          {base ? (
            <Linha rotulo="Categoria de base">
              <Link to={`/clubes/${base.clube_id}`} className="text-emerald-400">{base.clube}</Link>
            </Linha>
          ) : atual ? (
            <>
              <Linha rotulo={emprestado ? 'Emprestado a' : 'Clube'}>
                <Link to={`/clubes/${atual.clube_id}`} className="text-emerald-400">{atual.clube}</Link>
              </Linha>
              {emprestado && atual.clube_dono && <Linha rotulo="Clube dono">{atual.clube_dono}</Linha>}
              <Linha rotulo="Salário">{moeda(atual.salario_mensal)}/mês</Linha>
              <Linha rotulo="Contrato até">{data(atual.fim)}</Linha>
              {atual.protegido_ate && <Linha rotulo="Protegido até">{data(atual.protegido_ate)}</Linha>}
              {atual.multa_rescisoria != null && <Linha rotulo="Multa rescisória">{moeda(atual.multa_rescisoria)}</Linha>}
            </>
          ) : (
            <Linha rotulo="Situação">Agente livre</Linha>
          )}
          <Linha rotulo="Gols">⚽ {gols}</Linha>
        </div>

        <div className="mt-3 border-t border-slate-800 pt-3">
          <Atributos jogador={jogador} />
        </div>
      </div>

      <SectionTitle>Movimentações</SectionTitle>
      {movimentos.length === 0 ? (
        <Vazio>Sem transferências nesta temporada</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {movimentos.map((m, i) => (
            <li key={`${m.data_liga}-${i}`} className="p-3">
              <p className="flex items-baseline justify-between gap-3 text-sm font-medium">
                <span className="min-w-0 truncate">
                  {m.tipo === 'agente_livre' || !m.de ? 'Agente livre' : <Clube id={m.de_id} nome={m.de} />} →{' '}
                  {m.para ? <Clube id={m.para_id} nome={m.para} /> : '—'}
                </span>
                <span className="shrink-0 text-xs font-normal text-slate-500">{data(m.data_liga)}</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-300">
                  {m.tipo === 'agente_livre' ? 'Agente livre' : 'Transferência'}
                </span>
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${estiloPor[m.por] ?? 'bg-slate-800 text-slate-300'}`}>{m.por}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Valor {moeda(m.valor)} · Luvas {moeda(m.luvas)} · Salário {moeda(m.salario_mensal)}/mês
              </p>
            </li>
          ))}
        </ul>
      )}

      {lesoes.length > 0 && (
        <>
          <SectionTitle>Lesões</SectionTitle>
          <ul className="space-y-1 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300">
            {lesoes.map((l, i) => (
              <li key={i}><Lesao l={l} /></li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default function BuscaJogador() {
  const [texto, setTexto] = useState('')
  const [termo, setTermo] = useState('')
  // O jogador aberto fica no endereço (?jogador=ID): o botão voltar do navegador fecha o histórico
  const [params, setParams] = useSearchParams()
  const escolhido = Number(params.get('jogador')) || null
  const abrir = (id) =>
    setParams((atual) => {
      const novo = new URLSearchParams(atual)
      novo.set('jogador', id)
      return novo
    })
  const fechar = () =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual)
        novo.delete('jogador')
        return novo
      },
      { replace: true },
    )

  // Debounce: só pesquisa 300 ms depois da última tecla
  useEffect(() => {
    const t = setTimeout(() => setTermo(texto.trim()), ATRASO_MS)
    return () => clearTimeout(t)
  }, [texto])

  const pesquisavel = termo.length >= MINIMO_LETRAS
  const buscar = useCallback(
    async () => (pesquisavel ? supabase.rpc('buscar_jogadores', { p_q: termo, p_limite: 20 }) : { data: [] }),
    [termo, pesquisavel],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })

  if (escolhido) return <Historico jogadorId={escolhido} aoVoltar={fechar} />

  return (
    <>
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar jogador pelo nome"
        aria-label="Buscar jogador"
        autoComplete="off"
        className="mb-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
      />

      {texto.trim().length < MINIMO_LETRAS || !pesquisavel ? (
        <Vazio>Digite pelo menos {MINIMO_LETRAS} letras.</Vazio>
      ) : carregando ? (
        <Carregando />
      ) : !dados ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : dados.length === 0 ? (
        <Vazio>Nenhum jogador encontrado.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {dados.map((j) => (
            <li key={j.jogador_id}>
              <button type="button" onClick={() => abrir(j.jogador_id)} className="flex min-h-14 w-full items-center justify-between gap-3 p-3 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    <BandeiraJogador id={j.jogador_id} className="mr-1.5" />
                    {j.nome}
                  </span>
                  <span className="block truncate text-xs text-slate-400">
                    <PosBadge pos={j.posicao} className="mr-1.5" />{j.nota} · {j.idade != null && `${j.idade} anos · `}{j.situacao === 'base' ? `Base: ${j.clube}` : j.situacao === 'agente livre' || !j.clube ? 'Agente livre' : j.clube}
                    {j.situacao === 'emprestado' && ' (emprestado)'}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-slate-300">{moeda(j.valor)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
