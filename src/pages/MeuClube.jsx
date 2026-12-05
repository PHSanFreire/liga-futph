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

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuario.id), buscarParametros()])
    const elenco = meuClube
      ? exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', meuClube.id).order('nota', { ascending: false }).order('nome'))
      : []
    return { data: { meuClube, porId, parametros, elenco } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, elenco } = dados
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
    </section>
  )
}
