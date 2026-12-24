import { useCallback, useState } from 'react'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import FolhaNegociar from './FolhaNegociar.jsx'
import PosBadge from './PosBadge.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'
import Idade from './Idade.jsx'

const GRUPOS = [
  ['liberar', 'Pode liberar', 'Não fazem falta. Aceite até abaixo do valor de mercado.'],
  ['futuro', 'Não devem virar titulares', 'Jovens que, pela estimativa do scout, não chegam ao nível do seu time.'],
  ['aproveitar', 'Venda se vier oferta boa', 'Ainda ajudam, mas pela idade o valor só tende a cair. Compre o substituto antes.'],
]

function motivo(j) {
  const usado = j.jogos === 0 ? 'Não jogou nesta temporada' : `${j.jogos} ${j.jogos === 1 ? 'jogo' : 'jogos'} na temporada`
  if (j.grupo === 'aproveitar') return `${j.titular ? 'Titular' : 'Reserva'}, ${j.idade} anos. ${j.fase === 'cai' ? 'Já passou do auge.' : 'Está no auge.'}`
  if (j.fase === 'cai') return `${usado} e já passou do auge.`
  return `${usado}. Pode chegar a ${j.max}${j.alvo ? `, e ${j.alvo} rende ${j.base}` : ''}.`
}

function Linha({ j, aVenda, aoAbrir }) {
  return (
    <li>
      <button type="button" onClick={aoAbrir} className="flex w-full items-start gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-left hover:border-emerald-400/50">
        <NotaBadge nota={j.nota} className="size-10 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">
              <BandeiraJogador id={j.id} className="mr-1.5" />
              {j.nome}
            </span>
            <PosBadge pos={j.posicao} className="shrink-0" />
            <Idade idade={j.idade} posicao={j.posicao} />
          </span>
          <span className="mt-0.5 block text-sm text-slate-300">{motivo(j)}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-400">
            <span>
              Aceite a partir de <b className="text-slate-200">{moeda(j.minimo)}</b>
            </span>
            <span>Vale {moeda(j.valor)}</span>
            {aVenda != null && <span className="font-semibold text-sky-300">À venda por {moeda(aVenda)}</span>}
            <span>Salário {moeda(j.salario)}/mês</span>
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-500">›</span>
      </button>
    </li>
  )
}

async function buscar() {
  const [conselho, aVenda] = await Promise.all([supabase.rpc('comissao_negociar'), supabase.from('jogadores_a_venda').select('jogador_id, minimo')])
  if (conselho.error) return conselho
  return { data: { ...conselho.data, aVenda: new Map((aVenda.data ?? []).map((v) => [v.jogador_id, v.minimo])) } }
}

// Mercado > Sugestões > Quem negociar: jogadores do meu clube que a comissão acha melhor vender (RPC comissao_negociar)
export default function QuemNegociar({ semScout, aoAtualizarBase }) {
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  const [aberto, setAberto] = useState(null)
  const fechar = useCallback(() => setAberto(null), [])
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados?.ativo) return <Vazio>Os conselhos não estão disponíveis agora.</Vazio>
  if (dados.sem) return semScout

  return (
    <>
      <p className="text-sm text-slate-400">
        <b className="text-slate-200">{dados.scout}</b> avaliou o futuro de cada jogador{dados.diretor && <>, e o diretor <b className="text-slate-200">{dados.diretor}</b> calculou o preço</>}. Toque num jogador para pôr à venda ou rescindir.
      </p>
      {dados.lista.length === 0 && <Vazio>Ninguém para negociar: o elenco está enxuto.</Vazio>}
      {GRUPOS.map(([grupo, titulo, texto]) => {
        const lista = dados.lista.filter((j) => j.grupo === grupo)
        if (lista.length === 0) return null
        return (
          <section key={grupo}>
            <SectionTitle className="mt-5 mb-1">{titulo}</SectionTitle>
            <p className="mb-2 text-xs text-slate-500">{texto}</p>
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
              {lista.map((j) => (
                <Linha key={j.id} j={j} aVenda={dados.aVenda.get(j.id)} aoAbrir={() => setAberto(j)} />
              ))}
            </ul>
          </section>
        )
      })}
      {aberto && (
        <FolhaNegociar
          key={aberto.id}
          jogador={aberto}
          sugestao={aberto.minimo}
          aoFechar={fechar}
          aoConcluir={() => {
            fechar()
            recarregar()
            aoAtualizarBase?.()
          }}
        />
      )}
    </>
  )
}
