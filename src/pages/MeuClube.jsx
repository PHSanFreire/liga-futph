import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import { Lightbulb, UserMinus, UserPlus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AlertasDoClube from '../components/AlertasDoClube.jsx'
import BaseClube from '../components/BaseClube.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import { Enfermaria, Situacao } from '../components/Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import Estadio from '../components/Estadio.jsx'
import FolhaNegociar from '../components/FolhaNegociar.jsx'
import FolhaRenovacao from '../components/FolhaRenovacao.jsx'
import Treinador from '../components/Treinador.jsx'
import Preparacao from '../components/Preparacao.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import SemClube from '../components/SemClube.jsx'
import Vestiario from '../components/Vestiario.jsx'
import { usePendencias } from '../contexts/pendencias.js'
import { useAuth } from '../contexts/auth.js'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { textoDeJogos, useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { numeroCamisa } from '../lib/camisa.js'
import { confirmar } from '../lib/confirmar.js'
import { buscarClubes, buscarParametros, exigir, imposto } from '../lib/dados.js'
import { buscarDisponibilidade } from '../lib/disponibilidade.js'
import { AVISO_SALARIO, data, diasEntre, estaProtegido, moeda, textoContrato, textoProtecao, textoRetorno } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import PosBadge from '../components/PosBadge.jsx'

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

const atalho =
  'flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-slate-900 px-3 text-sm font-semibold text-emerald-400 hover:border-emerald-400'

// Alerta quando faltam 180 dias da liga ou menos, igual a alertas_do_clube
const AVISO_VENCIMENTO = 180

function AlertaContrato({ fim, hoje, emprestimo }) {
  if (!hoje || !fim) return null
  const faltam = diasEntre(hoje, fim)
  if (faltam > AVISO_VENCIMENTO) return null
  return (
    <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-xs font-medium text-amber-300">
      {faltam > 0
        ? `${emprestimo ? 'Empréstimo termina' : 'Contrato vence'} em ${data(fim)}`
        : 'Contrato vencido'}
    </p>
  )
}

// O alerta de contrato da comissão abre a tela já nesta parte (/meu-clube#comissao)
const irParaComissao = (el) => {
  if (el && window.location.hash === '#comissao') el.scrollIntoView()
}

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()
  // ?renovar=ID: vem do alerta de contrato e já abre a renovação
  const [params, setParams] = useSearchParams()
  const renovando = Number(params.get('renovar')) || null
  const setRenovando = useCallback((id) => setParams(id ? { renovar: String(id) } : {}, { replace: true }), [setParams])
  const fecharRenovacao = useCallback(() => setRenovando(null), [setRenovando])
  const { atualizar: atualizarAlertas } = usePendencias()
  const [negociando, setNegociando] = useState(null)
  const fecharNegociacao = useCallback(() => setNegociando(null), [])
  const { hoje } = useLiga()
  const { textoDoClube } = useSuperligas()

  const buscar = useCallback(async () => {
    const [{ meuClube, porId }, parametros] = await Promise.all([buscarClubes(usuario.id), buscarParametros()])
    const elenco = meuClube
      ? exigir(await supabase.from('elenco_atual').select('*').eq('clube_id', meuClube.id).order('nota', { ascending: false }).order('nome'))
      : []
    const cedidos = meuClube ? await buscarCedidos(meuClube.id) : []
    // Se a leitura de lesões falhar, o resto da tela continua funcionando
    const disponibilidade = await buscarDisponibilidade(elenco.map((j) => j.id)).catch(() => null)
    // Se falhar, só não mostra a etiqueta "À venda"
    const { data: aVenda } = meuClube ? await supabase.from('jogadores_a_venda').select('jogador_id, minimo').eq('clube_id', meuClube.id) : {}
    const { data: emprestar } = meuClube ? await supabase.from('jogadores_para_emprestar').select('jogador_id').eq('clube_id', meuClube.id) : {}
    return { data: { meuClube, porId, parametros, elenco, cedidos, disponibilidade, emprestar: new Set((emprestar ?? []).map((v) => v.jogador_id)), aVenda: new Map((aVenda ?? []).map((v) => [v.jogador_id, v.minimo])) } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  const energias = useEnergiaElenco(dados?.meuClube?.id)

  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, elenco, cedidos, disponibilidade, aVenda, emprestar } = dados
  if (!meuClube) return <SemClube />

  const camisas = numeroCamisa(elenco)
  const jogadorNegociando = elenco.find((j) => j.id === negociando)
  const jogadorRenovando = elenco.find((j) => j.id === renovando)

  function concluirRenovacao() {
    fecharRenovacao()
    recarregar()
    atualizarAlertas()
  }

  async function exercer(jogador) {
    const total = Number(jogador.opcao_compra) + imposto(jogador.opcao_compra, parametros.taxa_transferencia_pct)
    if (!(await confirmar(`Comprar ${jogador.nome} em definitivo? Total com imposto: ${moeda(total)}.`))) return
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
      {/* O campo é o destaque da tela: o resumo do clube fica numa linha discreta, treinador e departamentos no fim */}
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <div className="min-w-0">
          <h2 className="text-xl font-bold">
            <BandeiraClube id={meuClube.id} className="mr-2" />
            {meuClube.nome}
          </h2>
          {meuClube.nivel && <p className="text-xs text-slate-400">{textoDoClube(meuClube)}</p>}
        </div>
        <p className="flex flex-wrap gap-x-4 text-xs text-slate-400 tabular-nums">
          <span>
            Saldo <b className="font-semibold text-slate-200">{moeda(meuClube.saldo)}</b>
          </span>
          <span>
            Rating <b className="font-semibold text-slate-200">{meuClube.rating}</b>
          </span>
          <Link to="/dicas" className="-my-3 inline-flex min-h-11 items-center gap-1 font-semibold text-emerald-400">
            <Lightbulb aria-hidden="true" className="size-4" />
            Dicas
          </Link>
        </p>
      </header>

      <AlertasDoClube className="mt-3" />

      <div className="mt-3">
        <CampoEscalacao key={meuClube.id} clubeId={meuClube.id} fora={disponibilidade?.fora} energias={energias} podeEditar aoRenovar={setRenovando} />
      </div>

      {Number(parametros.motor_deptos) === 1 && (
        <nav aria-label="Conselhos da comissão técnica" className="mt-4 grid grid-cols-2 gap-2">
          <Link to="/mercado?aba=sugestoes" className={atalho}>
            <UserPlus aria-hidden="true" className="size-5 shrink-0" />
            Quem contratar
          </Link>
          <Link to="/mercado?aba=sugestoes&ver=negociar" className={atalho}>
            <UserMinus aria-hidden="true" className="size-5 shrink-0" />
            Quem negociar
          </Link>
        </nav>
      )}

      <Vestiario key={`vest-${meuClube.id}`} aoNegociar={setNegociando} />
      <Preparacao key={`prep-${meuClube.id}`} porId={porId} />
      <Estadio key={`est-${meuClube.id}`} porId={porId} aoMudar={recarregar} />

      <div className="mt-4">
      {disponibilidade ? (
        <Enfermaria jogadores={elenco} fora={disponibilidade.fora} />
      ) : (
        <p className="mt-3 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">
          Não foi possível carregar lesões e suspensões.
        </p>
      )}
      <SectionTitle>Elenco ({elenco.length})</SectionTitle>
      <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>
      {elenco.length === 0 ? (
        <Vazio>Seu clube não tem jogadores.</Vazio>
      ) : (
        <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {elenco.map((j) => {
            const emprestado = j.contrato_tipo === 'emprestimo'
            const temOpcao = emprestado && j.opcao_compra != null
            const vencendo = Boolean(hoje && j.contrato_fim) && diasEntre(hoje, j.contrato_fim) <= AVISO_VENCIMENTO
            return (
              <JogadorCard
                key={j.id}
                jogador={j}
                numero={camisas.get(j.id)}
                energia={energias.get(j.id)?.energia}
                fora={disponibilidade?.fora.has(j.id)}
                situacao={
                  disponibilidade && <Situacao indisponivel={disponibilidade.fora.get(j.id)} cartoes={disponibilidade.cartoes.get(j.id)} />
                }
                detalhes={[
                  ...textoDeJogos(energias.get(j.id)),
                  emprestado
                    ? ['Empréstimo', `retorna ${textoRetorno(j.contrato_fim, hoje)}`]
                    : ['Contrato', textoContrato(j.contrato_fim, hoje)],
                  ['Salário', `${moeda(j.salario_mensal)}/mês`],
                  ['Multa', moeda(j.multa_rescisoria)],
                  ...(estaProtegido(j.protegido_ate, hoje) ? [['', textoProtecao(j.protegido_ate, hoje)]] : []),
                ]}
                etiqueta={emprestado ? `Emprestado de ${porId.get(j.clube_dono_id)?.nome ?? 'outro clube'}` : [aVenda.has(j.id) && `À venda por ${moeda(aVenda.get(j.id))}`, emprestar.has(j.id) && 'Oferecido emprestado'].filter(Boolean).join(' · ') || null}
                rodape={
                  temOpcao || vencendo || !emprestado ? (
                    <div className="space-y-2">
                      {vencendo && <AlertaContrato fim={j.contrato_fim} hoje={hoje} emprestimo={emprestado} />}
                      {!emprestado && (
                        <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={atualizando}
                          onClick={() => setRenovando(j.id)}
                          className={`w-full rounded-lg px-3 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                            vencendo ? 'bg-amber-400 text-slate-950' : 'border border-slate-700 text-slate-300'
                          }`}
                        >
                          Renovar
                        </button>
                        <button
                          type="button"
                          disabled={atualizando}
                          onClick={() => setNegociando(j.id)}
                          className="w-full rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 disabled:opacity-50"
                        >
                          Vender ou emprestar
                        </button>
                        </div>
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

      <BaseClube
        key={`base-${meuClube.id}`}
        clubeId={meuClube.id}
        podeGerir
        aoSubir={recarregar}
        className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3"
      />

      {cedidos.length > 0 && (
        <>
          <SectionTitle className="mt-6 mb-2">Emprestados a outros clubes ({cedidos.length})</SectionTitle>
          {/* Só informação: sem ações de venda, multa ou empréstimo */}
          <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
            {cedidos.map((j) => (
              <li key={j.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <p className="font-medium">
                  <BandeiraJogador id={j.jogador_id ?? j.id} className="mr-1.5" />
                  {j.nome}
                </p>
                <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
                  <PosBadge pos={j.posicao} />
                  <span>
                    Clube: <BandeiraClube id={j.destinoId} className="mr-1" />
                    {porId.get(j.destinoId)?.nome ?? '—'}
                  </span>
                  <span>Retorna {textoRetorno(j.retorno, hoje)}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      <div id="comissao" ref={irParaComissao}>
        <Treinador key={`tec-${meuClube.id}`} clubeId={meuClube.id} podeGerir aoMudar={recarregar} />
      </div>
      </div>

      {jogadorNegociando && (
        <FolhaNegociar
          key={`neg-${jogadorNegociando.id}`}
          jogador={jogadorNegociando}
          aoFechar={fecharNegociacao}
          aoConcluir={() => {
            fecharNegociacao()
            recarregar()
          }}
        />
      )}
      {jogadorRenovando && (
        <FolhaRenovacao key={jogadorRenovando.id} jogador={jogadorRenovando} aoFechar={fecharRenovacao} aoConcluir={concluirRenovacao} />
      )}
    </section>
  )
}
