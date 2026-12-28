import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import { ClipboardList, Dumbbell, HeartPulse, Landmark, Lightbulb, Smile, Sprout, UserMinus, UserPlus, Users, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import BaseClube from '../components/BaseClube.jsx'
import CentroDoClube from '../components/CentroDoClube.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import { Enfermaria, Situacao } from '../components/Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import Estadio from '../components/Estadio.jsx'
import FolhaNegociar from '../components/FolhaNegociar.jsx'
import FolhaRenovacao from '../components/FolhaRenovacao.jsx'
import Treinador from '../components/Treinador.jsx'
import Roda from '../components/Roda.jsx'
import { SemBarra } from '../components/SetasDeTela.jsx'
import Preparacao from '../components/Preparacao.jsx'
import FolhaInferior from '../components/FolhaInferior.jsx'
import LinhaElenco from '../components/LinhaElenco.jsx'
import ResumoJogador from '../components/ResumoJogador.jsx'
import SemClube from '../components/SemClube.jsx'
import Vestiario from '../components/Vestiario.jsx'
import { usePendencias } from '../contexts/pendencias.js'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { numeroCamisa } from '../lib/camisa.js'
import { confirmar } from '../lib/confirmar.js'
import { buscarClubes, buscarParametros, exigir, imposto } from '../lib/dados.js'
import { buscarDisponibilidade, textoFora } from '../lib/disponibilidade.js'
import { data, diasEntre, estaProtegido, moeda, textoProtecao, textoRetorno } from '../lib/formato.js'
import { buscarOpinioes } from '../lib/opiniao.js'
import { corDaLiga } from '../lib/roda.js'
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

const buscarHumor = async () => ({ data: exigir(await supabase.rpc('humor_elenco')) })

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()
  // ?renovar=ID: vem do alerta de contrato e já abre a renovação
  const [params, setParams] = useSearchParams()
  const renovando = Number(params.get('renovar')) || null
  const setRenovando = useCallback((id) => setParams(id ? { renovar: String(id) } : {}, { replace: true }), [setParams])
  const fecharRenovacao = useCallback(() => setRenovando(null), [setRenovando])
  const { alertas, atualizar: atualizarAlertas } = usePendencias()
  const avisar = useToast()
  const [negociando, setNegociando] = useState(null)
  const fecharNegociacao = useCallback(() => setNegociando(null), [])
  const [vendo, setVendo] = useState(null) // jogador com a página aberta
  const [ajuste, setAjuste] = useState(null) // janela aberta: 'treino' | 'estadio'
  const fecharAjuste = useCallback(() => setAjuste(null), [])
  const fecharPagina = useCallback(() => setVendo(null), [])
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
    // Se falhar, só não mostra a etiqueta da fase
    const opiniao = meuClube ? await buscarOpinioes().catch(() => null) : null
    return { data: { meuClube, porId, parametros, elenco, cedidos, disponibilidade, opiniao, emprestar: new Set((emprestar ?? []).map((v) => v.jogador_id)), aVenda: new Map((aVenda ?? []).map((v) => [v.jogador_id, v.minimo])) } }
  }, [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar)

  const energias = useEnergiaElenco(dados?.meuClube?.id)
  const { dados: humor, recarregar: recarregarHumor } = useConsulta(buscarHumor, { manter: true })

  // Aviso que leva ao vestiário (/meu-clube#vestiario), abrindo agora ou já nesta tela. #comissao abre sozinha (Dobra)
  const { hash, key: visita } = useLocation()
  const pronto = Boolean(dados)
  useEffect(() => {
    if (pronto && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [pronto, hash, visita])

  if (carregando)
    return (
      <>
        <SemBarra />
        <Carregando />
      </>
    )
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />

  const { meuClube, porId, parametros, elenco, cedidos, disponibilidade, opiniao, aVenda, emprestar } = dados
  if (!meuClube) return <SemClube />

  const camisas = numeroCamisa(elenco)
  const jogadorNegociando = elenco.find((j) => j.id === negociando)
  const aberto = elenco.find((j) => j.id === vendo)
  const jogadorRenovando = elenco.find((j) => j.id === renovando)

  const venceLogo = (j) => Boolean(hoje && j.contrato_fim) && diasEntre(hoje, j.contrato_fim) <= AVISO_VENCIMENTO
  const avisosDe = (j) => {
    const emprestado = j.contrato_tipo === 'emprestimo'
    return [
      disponibilidade?.fora.has(j.id) && textoFora(disponibilidade.fora.get(j.id), hoje),
      emprestado && `Emprestado de ${porId.get(j.clube_dono_id)?.nome ?? 'outro clube'}`,
      venceLogo(j) && (diasEntre(hoje, j.contrato_fim) > 0 ? `${emprestado ? 'Volta' : 'Contrato até'} ${data(j.contrato_fim)}` : 'Contrato vencido'),
      aVenda.has(j.id) && 'À venda',
      emprestar.has(j.id) && 'Oferecido emprestado',
    ].filter(Boolean)
  }

  function concluirRenovacao() {
    fecharRenovacao()
    recarregar()
    atualizarAlertas()
  }

  async function exercer(jogador) {
    const total = Number(jogador.opcao_compra) + imposto(jogador.opcao_compra, parametros.taxa_transferencia_pct)
    if (!(await confirmar(`Comprar ${jogador.nome} em definitivo? Total com imposto: ${moeda(total)}.`))) return
    fecharPagina()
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

  const humores = new Map((humor?.lista ?? []).map((j) => [j.id, j]))
  const pediramParaSair = (humor?.lista ?? [])
    .filter((j) => j.pediu)
    .map((j) => ({ chave: `h-${j.id}`, urgente: true, curto: `${j.nome} pediu para sair`, para: '/meu-clube#vestiario' }))

  // No computador ficam junto dos botões do time, embaixo do campo; no celular estão na roda
  const atalhos = [
    ...(Number(parametros.motor_deptos) === 1
      ? [
          { chave: 'contratar', rotulo: 'Contratar', Icone: UserPlus, dica: 'Quem contratar', para: '/mercado?aba=sugestoes' },
          { chave: 'negociar', rotulo: 'Negociar', Icone: UserMinus, dica: 'Quem negociar', para: '/mercado?aba=sugestoes&ver=negociar' },
        ]
      : []),
    { chave: 'treino', rotulo: 'Treino', Icone: Dumbbell, dica: 'Treino e rodízio', aoTocar: () => setAjuste('treino') },
    { chave: 'estadio', rotulo: 'Estádio', Icone: Landmark, dica: 'Ingresso e tamanho do estádio', aoTocar: () => setAjuste('estadio') },
  ].map((a) => ({ ...a, soComputador: true }))

  // Roda do celular: partes desta tela (#), janelas de ajuste e mercado
  const deptos = Number(parametros.motor_deptos) === 1
  const fora = elenco.filter((j) => disponibilidade?.fora.has(j.id)).length
  const naRoda = [
    { chave: 'escalacao', rotulo: 'Escalação', Icone: ClipboardList, para: '/meu-clube#escalacao' },
    { chave: 'elenco', rotulo: 'Elenco', Icone: UsersRound, para: '/meu-clube#elenco' },
    { chave: 'treino', rotulo: 'Treino', Icone: Dumbbell, aoTocar: () => setAjuste('treino') },
    ...(deptos ? [{ chave: 'contratar', rotulo: 'Contratar', Icone: UserPlus, para: '/mercado?aba=sugestoes' }] : []),
    { chave: 'base', rotulo: 'Base', Icone: Sprout, para: '/meu-clube#base' },
    { chave: 'comissao', rotulo: 'Comissão', Icone: Users, para: '/meu-clube#comissao', selo: alertas?.vagas.length },
    { chave: 'estadio', rotulo: 'Estádio', Icone: Landmark, aoTocar: () => setAjuste('estadio') },
    ...(deptos ? [{ chave: 'negociar', rotulo: 'Negociar', Icone: UserMinus, para: '/mercado?aba=sugestoes&ver=negociar' }] : []),
    { chave: 'vestiario', rotulo: 'Vestiário', Icone: Smile, para: '/meu-clube#vestiario', selo: pediramParaSair.length, seloUrgente: true },
    fora > 0
      ? { chave: 'enfermaria', rotulo: 'Lesões', Icone: HeartPulse, para: '/meu-clube#enfermaria', selo: fora, seloUrgente: true }
      : { chave: 'enfermaria', rotulo: 'Lesões', Icone: HeartPulse, aoTocar: () => avisar('Ninguém machucado ou suspenso.') },
  ]

  return (
    <section>
      {/* Celular: a roda com o clube no centro. Computador: o resumo numa linha e o campo em destaque */}
      <Roda rotulo="Meu Clube" itens={naRoda} cor={corDaLiga(meuClube.superliga_id)} className="lg:hidden">
        <CentroDoClube clube={meuClube}>
          Rating <b className="text-slate-200 tabular-nums">{meuClube.rating}</b>
        </CentroDoClube>
      </Roda>
      <header className="hidden flex-wrap items-center lg:flex justify-between gap-x-6 gap-y-1">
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

      <div id="escalacao" className="mt-4 scroll-mt-[calc(var(--topo)+0.5rem)] lg:mt-3">
        <CampoEscalacao key={meuClube.id} clubeId={meuClube.id} fora={disponibilidade?.fora} energias={energias} podeEditar aoRenovar={setRenovando} atalhos={atalhos} urgentes={pediramParaSair} humores={humores} />
      </div>

      <div id="elenco" className="scroll-mt-[var(--topo)]">
      <SectionTitle>Elenco ({elenco.length})</SectionTitle>
      <p className="mb-2 text-xs text-slate-500">Toque no jogador para ver tudo: contrato, números e a opinião da comissão.</p>
      {elenco.length === 0 ? (
        <Vazio>Seu clube não tem jogadores.</Vazio>
      ) : (
        <ul className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
          {elenco.map((j) => (
            <LinhaElenco
              key={j.id}
              jogador={j}
              numero={camisas.get(j.id)}
              energia={energias.get(j.id)?.energia}
              opiniao={opiniao?.jogadores?.[j.id]}
              humor={humores.get(j.id)}
              fora={disponibilidade?.fora.has(j.id)}
              avisos={avisosDe(j)}
              aoAbrir={() => setVendo(j.id)}
            />
          ))}
        </ul>
      )}

      <div id="vestiario" className="scroll-mt-24">
        <Vestiario dados={humor} recarregar={recarregarHumor} aoNegociar={setNegociando} />
      </div>
      {!disponibilidade && (
        <p className="mt-3 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">
          Não foi possível carregar lesões e suspensões.
        </p>
      )}
      {disponibilidade && <Enfermaria jogadores={elenco} fora={disponibilidade.fora} />}

      <div id="base" className="scroll-mt-[var(--topo)]">
      <BaseClube
        key={`base-${meuClube.id}`}
        clubeId={meuClube.id}
        podeGerir
        aoSubir={recarregar}
        className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3"
      />
      </div>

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

      <Treinador key={`tec-${meuClube.id}`} clubeId={meuClube.id} podeGerir aoMudar={recarregar} />
      </div>

      {aberto && (
        <FolhaInferior titulo={`${camisas.get(aberto.id)} · ${aberto.nome}`} icone={<BandeiraJogador id={aberto.id} className="mr-2" />} aoFechar={fecharPagina} centro larga>
          <ResumoJogador key={aberto.id} jogador={aberto}>
            <div className="mb-4 space-y-2">
              {disponibilidade && <Situacao indisponivel={disponibilidade.fora.get(aberto.id)} cartoes={disponibilidade.cartoes.get(aberto.id)} />}
              {venceLogo(aberto) && <AlertaContrato fim={aberto.contrato_fim} hoje={hoje} emprestimo={aberto.contrato_tipo === 'emprestimo'} />}
              {aVenda.has(aberto.id) && <p className="text-xs font-medium text-sky-300">À venda por {moeda(aVenda.get(aberto.id))}</p>}
              {estaProtegido(aberto.protegido_ate, hoje) && <p className="text-xs text-slate-400">{textoProtecao(aberto.protegido_ate, hoje)}</p>}
              {aberto.contrato_tipo !== 'emprestimo' ? (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['Renovar', setRenovando],
                    ['Vender ou emprestar', setNegociando],
                  ].map(([rotulo, abrir]) => (
                    <button
                      key={rotulo}
                      type="button"
                      disabled={atualizando}
                      onClick={() => {
                        fecharPagina()
                        abrir(aberto.id)
                      }}
                      className="min-h-11 rounded-lg border border-emerald-500 px-2 text-sm font-semibold text-emerald-400 disabled:opacity-50"
                    >
                      {rotulo}
                    </button>
                  ))}
                </div>
              ) : (
                aberto.opcao_compra != null && (
                  <button type="button" disabled={ocupado || atualizando} onClick={() => exercer(aberto)} className="min-h-11 w-full rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-50">
                    {ocupado ? 'Aguarde…' : `Exercer opção de compra (${moeda(aberto.opcao_compra)} + imposto)`}
                  </button>
                )
              )}
            </div>
          </ResumoJogador>
        </FolhaInferior>
      )}
      {ajuste && (
        <FolhaInferior titulo={ajuste === 'treino' ? 'Treino e rodízio' : 'Estádio'} aoFechar={fecharAjuste} centro larga>
          {ajuste === 'treino' ? <Preparacao porId={porId} /> : <Estadio porId={porId} aoMudar={recarregar} />}
        </FolhaInferior>
      )}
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
