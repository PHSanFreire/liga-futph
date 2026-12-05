import { useCallback } from 'react'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useAcao } from '../hooks/useAcao.js'
import { buscarClubes, buscarParametros, exigir, imposto } from '../lib/dados.js'
import { data, estaProtegido, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'

// Jogadores do meu clube que estão emprestados a outros
async function buscarCedidos(clubeId) {
  const originais = exigir(
    await supabase
      .from('contratos')
      .select('jogador_id, jogadores(nome, posicao, nota)')
      .eq('clube_id', clubeId)
      .eq('status', 'emprestado'),
  )
  if (originais.length === 0) return []

  const emprestimos = exigir(
    await supabase
      .from('contratos')
      .select('jogador_id, clube_id, fim')
      .eq('tipo', 'emprestimo')
      .eq('status', 'ativo')
      .in('jogador_id', originais.map((c) => c.jogador_id)),
  )
  const porJogador = new Map(emprestimos.map((e) => [e.jogador_id, e]))

  return originais
    .map((c) => ({
      id: c.jogador_id,
      ...c.jogadores,
      destinoId: porJogador.get(c.jogador_id)?.clube_id,
      retorno: porJogador.get(c.jogador_id)?.fim,
    }))
    .sort((a, b) => b.nota - a.nota || a.nome.localeCompare(b.nome))
}

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuario.id), buscarParametros()])
    const elenco = meuClube
      ? exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', meuClube.id).order('nota', { ascending: false }).order('nome'))
      : []
    const cedidos = meuClube ? await buscarCedidos(meuClube.id) : []
    return { data: { meuClube, porId, parametros, elenco, cedidos } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, elenco, cedidos } = dados
  if (!meuClube) return <SemClube />

  function exercer(jogador) {
    const total = Number(jogador.opcao_compra) + imposto(jogador.opcao_compra, parametros.taxa_transferencia_pct)
    if (!window.confirm(`Comprar ${jogador.nome} em definitivo? Total com imposto: ${moeda(total)}.`)) return
    executar(
      'exercer_opcao_compra',
      async () => {
        const contrato = exigir(
          await supabase
            .from('contratos')
            .select('id')
            .eq('jogador_id', jogador.id)
            .eq('clube_id', meuClube.id)
            .eq('tipo', 'emprestimo')
            .eq('status', 'ativo')
            .maybeSingle(),
        )
        if (!contrato) throw new Error('Empréstimo ativo não encontrado.')
        return { p_contrato_emprestimo: contrato.id }
      },
      `${jogador.nome} agora é seu em definitivo!`,
      recarregar,
    )
  }

  return (
    <section>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-xl font-semibold">{meuClube.nome}</h2>
        <p className="mt-1 text-sm text-slate-400">
          Saldo <span className="font-semibold text-emerald-400">{moeda(meuClube.saldo)}</span> · Rating{' '}
          <span className="font-semibold text-slate-100">{meuClube.rating}</span>
        </p>
      </div>

      <h3 className="mt-5 mb-2 font-semibold">Elenco ({elenco.length})</h3>
      {elenco.length === 0 ? (
        <Vazio>Seu clube não tem jogadores.</Vazio>
      ) : (
        <ul className="space-y-2">
          {elenco.map((j) => {
            const emprestado = j.contrato_tipo === 'emprestimo'
            return (
              <JogadorCard
                key={j.id}
                jogador={j}
                detalhes={[
                  ['Contrato até', data(j.contrato_fim)],
                  ['Salário mensal', moeda(j.salario_mensal)],
                  ['Multa', moeda(j.multa_rescisoria)],
                  ...(estaProtegido(j.protegido_ate) ? [['Protegido até', data(j.protegido_ate)]] : []),
                ]}
                etiqueta={emprestado ? `Emprestado de ${porId.get(j.clube_dono_id)?.nome ?? 'outro clube'}` : null}
                rodape={
                  emprestado && j.opcao_compra != null ? (
                    <button
                      type="button"
                      disabled={ocupado || atualizando}
                      onClick={() => exercer(j)}
                      className="w-full rounded-lg bg-emerald-500 px-3 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
                    >
                      {ocupado ? 'Aguarde…' : `Exercer opção de compra (${moeda(j.opcao_compra)} + imposto)`}
                    </button>
                  ) : null
                }
              />
            )
          })}
        </ul>
      )}

      {cedidos.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 font-semibold">Emprestados a outros clubes ({cedidos.length})</h3>
          {/* Só informação: sem ações de venda, multa ou empréstimo */}
          <ul className="space-y-2">
            {cedidos.map((j) => (
              <li key={j.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <p className="font-medium">{j.nome}</p>
                <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">{j.posicao}</span>
                  <span>Clube: {porId.get(j.destinoId)?.nome ?? '—'}</span>
                  <span>Retorna em: {data(j.retorno)}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
