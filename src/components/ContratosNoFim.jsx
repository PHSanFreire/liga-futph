import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda, moedaCurta } from '../lib/formato.js'
import { lerPosicoes } from '../lib/posicao.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraClube, BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FiltroPosicoes from './FiltroPosicoes.jsx'
import PosBadge from './PosBadge.jsx'
import PreContrato from './PreContrato.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Tabs from './ui/Tabs.jsx'

const NOTAS = [0, 70, 75, 80, 85]
const POR_PAGINA = 30
const campo = 'min-h-11 min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 text-base'
const ESTADO = { aberta: ['Esperando a resposta', 'text-sky-300'], assinado: ['Assinado', 'text-success-400'], recusada: ['Não deu certo', 'text-red-400'], cancelada: ['Você desistiu', 'text-slate-400'], cumprido: ['Já chegou', 'text-success-400'], caiu: ['Não vem mais', 'text-red-400'] }

// O que a imprensa diz da conversa dele com o clube da máquina
const RENOVA = { travada: 'Renovação travada', nao_quer: 'Não quer renovar' }

const Nome = ({ j, id }) => (
  <span className="flex min-w-0 items-center gap-1.5 font-medium">
    <BandeiraJogador id={id} />
    <span className="truncate">{j.nome}</span>
    <PosBadge pos={j.posicao} />
    <b>{j.nota}</b>
  </span>
)

// O que a linha diz: já assinou, já pode ou a data em que abre
function Situacao({ j }) {
  if (j.assinou) return <span className="text-slate-400">Vai para o {j.assinou} em {data(j.fim)}</span>
  if (!j.pode) return <span className="text-amber-300">Pode assinar a partir de {data(j.abre)}</span>
  return (
    <span className="text-success-400">
      Já pode assinar{j.ofertas > 0 && ` · ${j.ofertas} ${j.ofertas === 1 ? 'clube na disputa' : 'clubes na disputa'}`}
    </span>
  )
}

// Mercado > Fim de contrato: quem está perto de ficar livre e as minhas ofertas de pré-contrato (RPC contratos_no_fim)
export default function ContratosNoFim({ porId, meuClube, aoMudou }) {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const [quem, setQuem] = useState(params.get('meus') === '1' && meuClube ? 'meus' : 'todos')
  const [posicao, setPosicao] = useState('')
  const [nota, setNota] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [aberto, setAberto] = useState(null)
  const { ocupado, executar } = useAcao()

  const buscar = useCallback(
    () => {
      const { lista, todas } = lerPosicoes(posicao)
      return supabase.rpc('contratos_no_fim', { p_posicoes: lista.length ? lista : null, p_todas: todas, p_nota: nota, p_meus: quem === 'meus', p_pagina: pagina })
    },
    [posicao, nota, quem, pagina],
  )
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  const mudar = (fn) => (v) => {
    fn(v)
    setPagina(1)
  }
  const fechar = useCallback(() => setAberto(null), [])
  const concluir = () => {
    fechar()
    recarregar()
    aoMudou?.()
  }

  async function desistir(o) {
    if (!(await confirmar(`Desistir de ${o.nome}? Você só poderá tentar de novo depois que a janela de transferências virar.`, { perigo: true }))) return
    executar('cancelar_pre_contrato', { p_id: o.id }, 'Oferta cancelada.', concluir)
  }

  const paginas = dados ? Math.max(1, Math.ceil(dados.total / POR_PAGINA)) : 1
  return (
    <>
      <p className="mb-3 text-sm text-slate-300">
        Nos últimos 6 meses de contrato, o jogador pode assinar com outro clube sem o dele receber nada. Ele só muda quando o contrato acabar.
      </p>

      {dados?.enviadas?.length > 0 && (
        <>
          <SectionTitle className="mb-2">Minhas ofertas</SectionTitle>
          <ul className="mb-5 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
            {dados.enviadas.map((o) => (
              <li key={o.id} className="flex items-center gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <Nome j={o} id={o.jogador_id} />
                  <p className="mt-0.5 text-xs text-slate-400">
                    <b className={ESTADO[o.status][1]}>{ESTADO[o.status][0]}</b>
                    {o.status === 'aberta' && ` até ${data(o.decide_em)}`}
                    {o.status === 'assinado' && `: chega em ${data(o.chega)}. Guarde uma vaga no elenco`}
                    {['recusada', 'caiu'].includes(o.status) && o.motivo && `: ${o.motivo}`}
                  </p>
                  <p className="text-xs text-slate-500">{moeda(o.salario)}/mês · luvas {moedaCurta(o.luvas)}</p>
                </div>
                {o.status === 'aberta' && (
                  <button type="button" disabled={ocupado} onClick={() => desistir(o)} className="min-h-11 shrink-0 rounded-lg border border-slate-700 px-3 text-sm disabled:opacity-50">
                    Desistir
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {meuClube && <Tabs opcoes={[['todos', 'Todos os clubes'], ['meus', 'Meu elenco']]} ativa={quem} aoMudar={mudar(setQuem)} className="mb-2" />}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <FiltroPosicoes valor={posicao} aoMudar={mudar(setPosicao)} />
        <select value={nota} onChange={(e) => mudar(setNota)(Number(e.target.value))} aria-label="Nota mínima" className={campo}>
          {NOTAS.map((n) => <option key={n} value={n}>{n ? `Nota ${n}+` : 'Nota'}</option>)}
        </select>
      </div>

      {carregando ? (
        <Carregando />
      ) : erro ? (
        <Erro erro={erro} aoTentar={recarregar} />
      ) : !dados?.lista?.length ? (
        <Vazio>{quem === 'meus' ? 'Ninguém do seu elenco está perto do fim do contrato.' : 'Nenhum contrato perto do fim com esse filtro.'}</Vazio>
      ) : (
        <>
          <p className="mb-2 text-xs text-slate-400">
            {dados.total} {dados.total === 1 ? 'contrato acaba' : 'contratos acabam'} nos próximos 15 meses.
            {dados.podem === 0 && dados.abre && ` Os primeiros podem assinar em ${data(dados.abre)}.`}
          </p>
          <ul className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
            {dados.lista.map((j) => (
              <li key={j.id} className="min-w-0">
                <button type="button" onClick={() => (j.meu && !j.assinou ? navegar(`/meu-clube?renovar=${j.id}`) : setAberto(j))} className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-left text-sm hover:border-emerald-400/50">
                  <Nome j={j} id={j.id} />
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                    <BandeiraClube id={j.clube_id} />
                    <span className="truncate">{porId.get(j.clube_id)?.nome ?? '—'}</span>
                    <span className="shrink-0">· {j.idade} anos · vale {moedaCurta(j.valor)}</span>
                  </span>
                  {j.posicoes?.length > 0 && <span className="mt-1 block text-xs font-semibold text-slate-400">também {j.posicoes.join(', ')}</span>}
                  <span className="mt-1 block text-xs">
                    <Situacao j={j} />
                    {j.meu && !j.assinou && <b className="text-emerald-400"> · Renovar</b>}
                    {RENOVA[j.renova] && !j.assinou && <b className="text-slate-300"> · {RENOVA[j.renova]}</b>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {paginas > 1 && (
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <button type="button" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)} className="min-h-11 rounded-lg border border-slate-700 px-4 disabled:opacity-40">Anterior</button>
              <span className="text-slate-400">Página {pagina} de {paginas}</span>
              <button type="button" disabled={pagina >= paginas} onClick={() => setPagina(pagina + 1)} className="min-h-11 rounded-lg border border-slate-700 px-4 disabled:opacity-40">Próxima</button>
            </div>
          )}
        </>
      )}

      {aberto && <PreContrato jogador={aberto} clube={porId.get(aberto.clube_id)} temClube={Boolean(meuClube)} aoFechar={fechar} aoConcluir={concluir} />}
    </>
  )
}
