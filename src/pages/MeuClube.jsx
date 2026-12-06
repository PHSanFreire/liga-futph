import { useCallback, useState } from 'react'
import { Enfermaria, Situacao } from '../components/Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FolhaRenovacao from '../components/FolhaRenovacao.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import SemClube from '../components/SemClube.jsx'
import { useAuth } from '../contexts/auth.js'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { useNomesLigas } from '../hooks/useNomesLigas.js'
import { buscarClubes, buscarParametros, exigir, imposto } from '../lib/dados.js'
import { buscarDisponibilidade } from '../lib/disponibilidade.js'
import { AVISO_SALARIO, diasEntre, estaProtegido, formatarPrazo, moeda, textoContrato, textoProtecao, textoRetorno } from '../lib/formato.js'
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

// Alerta quando faltam 2 meses (56 dias) ou menos
const AVISO_VENCIMENTO = 56

function AlertaContrato({ fim, hoje, emprestimo }) {
  if (!hoje || !fim) return null
  const faltam = diasEntre(hoje, fim)
  if (faltam > AVISO_VENCIMENTO) return null
  return (
    <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-xs font-medium text-amber-300">
      {faltam > 0
        ? `${emprestimo ? 'Empréstimo termina' : 'Contrato vence'} em ${formatarPrazo(faltam)}`
        : 'Contrato vencido'}
    </p>
  )
}

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()
  const [renovando, setRenovando] = useState(null)
  const fecharRenovacao = useCallback(() => setRenovando(null), [])
  const { hoje } = useLiga()
  const { nomeLiga } = useNomesLigas()

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuario.id), buscarParametros()])
    const elenco = meuClube
      ? exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', meuClube.id).order('nota', { ascending: false }).order('nome'))
      : []
    const cedidos = meuClube ? await buscarCedidos(meuClube.id) : []
    // Se a leitura de lesões falhar, o resto da tela continua funcionando
    const disponibilidade = await buscarDisponibilidade(elenco.map((j) => j.id)).catch(() => null)
    return { data: { meuClube, porId, parametros, elenco, cedidos, disponibilidade } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, elenco, cedidos, disponibilidade } = dados
  if (!meuClube) return <SemClube />

  const jogadorRenovando = elenco.find((j) => j.id === renovando)

  function concluirRenovacao() {
    fecharRenovacao()
    recarregar()
  }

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
        {meuClube.nivel && <p className="text-xs text-slate-400">{nomeLiga(meuClube.nivel, meuClube.grupo)}</p>}
        <p className="mt-1 text-sm text-slate-400">
          Saldo <span className="font-semibold text-emerald-400">{moeda(meuClube.saldo)}</span> · Rating{' '}
          <span className="font-semibold text-slate-100">{meuClube.rating}</span>
        </p>
      </div>

      {disponibilidade ? (
        <Enfermaria jogadores={elenco} fora={disponibilidade.fora} />
      ) : (
        <p className="mt-3 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">
          Não foi possível carregar lesões e suspensões.
        </p>
      )}

      <h3 className="mt-5 mb-2 font-semibold">Elenco ({elenco.length})</h3>
      <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>
      {elenco.length === 0 ? (
        <Vazio>Seu clube não tem jogadores.</Vazio>
      ) : (
        <ul className="space-y-2">
          {elenco.map((j) => {
            const emprestado = j.contrato_tipo === 'emprestimo'
            const temOpcao = emprestado && j.opcao_compra != null
            const vencendo = Boolean(hoje && j.contrato_fim) && diasEntre(hoje, j.contrato_fim) <= AVISO_VENCIMENTO
            return (
              <JogadorCard
                key={j.id}
                jogador={j}
                fora={disponibilidade?.fora.has(j.id)}
                situacao={
                  disponibilidade && <Situacao indisponivel={disponibilidade.fora.get(j.id)} cartoes={disponibilidade.cartoes.get(j.id)} />
                }
                detalhes={[
                  emprestado
                    ? ['Empréstimo', `retorna ${textoRetorno(j.contrato_fim, hoje)}`]
                    : ['Contrato', textoContrato(j.contrato_fim, hoje)],
                  ['Salário', `${moeda(j.salario_mensal)}/mês`],
                  ['Multa', moeda(j.multa_rescisoria)],
                  ...(estaProtegido(j.protegido_ate, hoje) ? [['', textoProtecao(j.protegido_ate, hoje)]] : []),
                ]}
                etiqueta={emprestado ? `Emprestado de ${porId.get(j.clube_dono_id)?.nome ?? 'outro clube'}` : null}
                rodape={
                  temOpcao || vencendo || !emprestado ? (
                    <div className="space-y-2">
                      {vencendo && <AlertaContrato fim={j.contrato_fim} hoje={hoje} emprestimo={emprestado} />}
                      {!emprestado && (
                        <button
                          type="button"
                          disabled={atualizando}
                          onClick={() => setRenovando(j.id)}
                          className={`w-full rounded-lg px-3 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                            vencendo ? 'bg-amber-400 text-slate-950' : 'border border-slate-700 text-slate-300'
                          }`}
                        >
                          Renovar contrato
                        </button>
                      )}
                      {temOpcao && (
                        <button
                          type="button"
                          disabled={ocupado || atualizando}
                          onClick={() => exercer(j)}
                          className="w-full rounded-lg bg-emerald-500 px-3 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
                        >
                          {ocupado ? 'Aguarde…' : `Exercer opção de compra (${moeda(j.opcao_compra)} + imposto)`}
                        </button>
                      )}
                    </div>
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
                  <span>Retorna {textoRetorno(j.retorno, hoje)}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      {jogadorRenovando && (
        <FolhaRenovacao key={jogadorRenovando.id} jogador={jogadorRenovando} aoFechar={fecharRenovacao} aoConcluir={concluirRenovacao} />
      )}
    </section>
  )
}
