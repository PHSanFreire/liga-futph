import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import ModalLance from '../components/ModalLance.jsx'
import ResumoLeilao from '../components/ResumoLeilao.jsx'
import { useAuth } from '../contexts/auth.js'
import { useLeiloes } from '../contexts/leiloes.js'
import { useAgora, useIntervalo } from '../hooks/useIntervalo.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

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

export default function EscolherClube() {
  const { usuario } = useAuth()
  const [selecionado, setSelecionado] = useState(null)
  const fechar = useCallback(() => setSelecionado(null), [])
  const agora = useAgora(1000)

  const buscar = useCallback(async () => {
    const [{ meuClube }, carteira, clubes, ligas, incremento] = await Promise.all([
      buscarClubes(usuario.id),
      supabase.from('carteiras').select('saldo').eq('perfil_id', usuario.id).maybeSingle().then(exigir),
      supabase.from('clubes').select('id, nome, liga_real_id, preco_base').eq('tipo', 'maquina').eq('ativo', true).order('preco_base').order('nome').then(exigir),
      supabase.from('ligas_reais').select('id, nome').then(exigir),
      supabase.from('parametros').select('valor').eq('chave', 'leilao_incremento_min').maybeSingle().then(exigir),
    ])
    return {
      data: {
        meuClube,
        carteira: Number(carteira?.saldo ?? 0),
        clubes,
        ligas: new Map(ligas.map((l) => [l.id, l.nome])),
        incremento: Number(incremento?.valor ?? 0),
      },
    }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)
  const abertos = useLeiloes()
  const elencos = useConsulta(buscarValoresDeElenco)
  useIntervalo(recarregar, 15000)

  function atualizarTudo() {
    recarregar()
    abertos.recarregar()
  }

  if (carregando || abertos.carregando) return <Carregando />
  // Sem a lista de leilões o lance mínimo ficaria errado, então trata como erro da tela
  if (erro || abertos.erro) return <Erro erro={erro ?? abertos.erro} aoTentar={atualizarTudo} />

  const { meuClube, carteira, clubes, ligas, incremento } = dados
  const leiloes = new Map(abertos.leiloes.map((l) => [l.clube_id, l]))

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
    atualizarTudo()
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Escolher clube</h2>
        <button type="button" disabled={atualizando || abertos.atualizando} onClick={atualizarTudo} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-50">
          {atualizando || abertos.atualizando ? 'Atualizando…' : 'Atualizar'}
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
                  <p className="mt-2 rounded-lg bg-slate-950 p-2">
                    <ResumoLeilao leilao={leilao} usuarioId={usuario.id} agora={agora} />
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
        <ModalLance key={clube.id} clube={clube} minimo={minimoDe(clube)} carteira={carteira} aoFechar={fechar} aoConcluir={concluir} />
      )}
    </section>
  )
}
