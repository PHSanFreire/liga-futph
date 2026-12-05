import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import CampoValor from '../components/CampoValor.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FolhaInferior from '../components/FolhaInferior.jsx'
import { useAuth } from '../contexts/auth.js'
import { useAcao } from '../hooks/useAcao.js'
import { useAgora, useIntervalo } from '../hooks/useIntervalo.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { contagemRegressiva, lerValor } from '../lib/valores.js'

// Soma o valor dos jogadores de cada clube (em blocos: o Supabase limita as linhas)
async function buscarValoresDeElenco() {
  const totais = new Map()
  for (let inicio = 0; ; inicio += 1000) {
    const linhas = exigir(
      await supabase.from('elenco_atual').select('id, clube_id, valor').order('id').range(inicio, inicio + 999),
    )
    for (const j of linhas) totais.set(j.clube_id, (totais.get(j.clube_id) ?? 0) + Number(j.valor))
    if (linhas.length < 1000) return { data: totais }
  }
}

function Lance({ clube, minimo, carteira, aoFechar, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState(() => String(minimo))
  const valor = lerValor(texto)

  let motivo = null
  if (valor === null) motivo = 'Informe um valor.'
  else if (valor < minimo) motivo = `O lance mínimo é ${moeda(minimo)}.`
  else if (valor > carteira) motivo = 'O lance é maior que o saldo da sua carteira.'

  function enviar(e) {
    e.preventDefault()
    if (motivo) return
    if (!window.confirm(`Dar um lance de ${moeda(valor)} pelo ${clube.nome}?`)) return
    executar('dar_lance_clube', { p_clube: clube.id, p_valor: valor }, 'Lance registrado!', aoConcluir)
  }

  return (
    <FolhaInferior titulo={`Lance: ${clube.nome}`} aoFechar={aoFechar}>
      <form onSubmit={enviar} className="space-y-3">
        <p className="text-sm text-slate-400">
          Sua carteira: <span className="font-semibold text-emerald-400">{moeda(carteira)}</span> · mínimo {moeda(minimo)}
        </p>
        <CampoValor rotulo="Valor do lance" valor={texto} aoMudar={setTexto} />
        <p className="rounded-lg bg-slate-900 p-3 text-xs text-slate-400">
          Se você vencer, o valor pago pelo clube desaparece. O que sobrar da sua carteira vira o caixa do clube.
        </p>
        {valor !== null && !motivo && <p className="text-sm">Caixa do clube se vencer: {moeda(carteira - valor)}</p>}
        {motivo && <p role="alert" className="text-sm text-amber-300">{motivo}</p>}
        <button
          type="submit"
          disabled={ocupado || Boolean(motivo)}
          className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {ocupado ? 'Aguarde…' : 'Dar lance'}
        </button>
      </form>
    </FolhaInferior>
  )
}

export default function EscolherClube() {
  const { usuario } = useAuth()
  const [selecionado, setSelecionado] = useState(null)
  const fechar = useCallback(() => setSelecionado(null), [])
  const agora = useAgora(1000)

  const buscar = useCallback(async () => {
    const [{ meuClube }, carteira, clubes, ligas, leiloes, incremento] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('carteiras').select('saldo').eq('perfil_id', usuario.id).maybeSingle().then(exigir),
      supabase.from('clubes').select('id, nome, liga_real_id, preco_base').eq('tipo', 'maquina').eq('ativo', true).order('preco_base').order('nome').then(exigir),
      supabase.from('ligas_reais').select('id, nome').then(exigir),
      supabase.from('leiloes_clube').select('id, clube_id, lider_id, valor_atual, expira_em, perfis!lider_id(apelido)').eq('status', 'aberto').then(exigir),
      supabase.from('parametros').select('valor').eq('chave', 'leilao_incremento_min').maybeSingle().then(exigir),
    ])
    return {
      data: {
        meuClube,
        carteira: Number(carteira?.saldo ?? 0),
        clubes,
        ligas: new Map(ligas.map((l) => [l.id, l.nome])),
        leiloes: new Map(leiloes.map((l) => [l.clube_id, l])),
        incremento: Number(incremento?.valor ?? 0),
      },
    }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)
  const elencos = useConsulta(buscarValoresDeElenco)
  useIntervalo(recarregar, 15000)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, carteira, clubes, ligas, leiloes, incremento } = dados

  if (meuClube) {
    return (
      <div className="py-10 text-center">
        <p>
          Você já tem um clube: <span className="font-semibold">{meuClube.nome}</span>
        </p>
        <Link to="/meu-clube" className="mt-3 inline-block rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950">
          Ir para Meu Clube
        </Link>
      </div>
    )
  }

  const minimoDe = (clube) => {
    const leilao = leiloes.get(clube.id)
    return leilao ? Number(leilao.valor_atual) + incremento : Number(clube.preco_base ?? 0)
  }
  const liderando = [...leiloes.values()].find((l) => l.lider_id === usuario.id)
  const clube = clubes.find((c) => c.id === selecionado)

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Escolher clube</h2>
        <button type="button" disabled={atualizando} onClick={recarregar} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <div className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-center">
        <p className="text-sm text-slate-400">Sua carteira</p>
        <p className="text-2xl font-bold break-words text-emerald-400">{moeda(carteira)}</p>
      </div>

      {clubes.length === 0 ? (
        <Vazio>Nenhum clube disponível no momento.</Vazio>
      ) : (
        <ul className="space-y-2">
          {clubes.map((c) => {
            const leilao = leiloes.get(c.id)
            const lidero = leilao?.lider_id === usuario.id
            const encerrando = Boolean(leilao) && new Date(leilao.expira_em).getTime() <= agora
            const semOrcamento = minimoDe(c) > carteira
            let rotulo = 'Dar lance'
            if (lidero) rotulo = 'Você lidera'
            else if (encerrando) rotulo = 'Encerrando…'
            else if (semOrcamento) rotulo = 'Acima do seu orçamento'
            else if (liderando) rotulo = 'Você já lidera outro leilão'

            return (
              <li key={c.id} className={`rounded-xl border p-3 ${lidero ? 'border-emerald-700 bg-emerald-950/40' : 'border-slate-800 bg-slate-900'} ${semOrcamento && !lidero ? 'opacity-60' : ''}`}>
                <p className="font-medium">{c.nome}</p>
                <p className="text-xs text-slate-500">{ligas.get(c.liga_real_id) ?? '—'}</p>
                <p className="mt-1 text-sm text-slate-300">
                  Preço base {moeda(c.preco_base)}
                  <span className="block text-xs text-slate-500">
                    Valor do elenco: {elencos.carregando ? '…' : elencos.erro ? 'indisponível' : moeda(elencos.dados.get(c.id) ?? 0)}
                  </span>
                </p>
                {leilao && (
                  <p className="mt-2 rounded-lg bg-slate-950 p-2 text-xs">
                    Líder: <span className="font-semibold">{lidero ? 'você' : (leilao.perfis?.apelido ?? '—')}</span> · lance {moeda(leilao.valor_atual)}
                    <span className="block text-amber-300 tabular-nums">
                      {encerrando ? 'Encerrando (pode levar até 5 minutos)' : `Termina em ${contagemRegressiva(leilao.expira_em, agora)}`}
                    </span>
                  </p>
                )}
                <button
                  type="button"
                  disabled={rotulo !== 'Dar lance'}
                  onClick={() => setSelecionado(c.id)}
                  className="mt-2 w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {rotulo}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {clube && (
        <Lance key={clube.id} clube={clube} minimo={minimoDe(clube)} carteira={carteira} aoFechar={fechar} aoConcluir={concluir} />
      )}
    </section>
  )
}
