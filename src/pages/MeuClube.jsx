import { BandeiraClube, BandeiraJogador } from '../components/Bandeira.jsx'
import { ClipboardList, Dumbbell, FileClock, Handshake, Landmark, Smile, Sprout, UserMinus, UserPlus, UserX, Users, UsersRound, Wallet } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import Amistosos from '../components/Amistosos.jsx'
import BaseClube from '../components/BaseClube.jsx'
import CentroDoClube from '../components/CentroDoClube.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import { BarraFairPlay } from '../components/FairPlay.jsx'
import { Enfermaria, Situacao } from '../components/Disponibilidade.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import Estadio from '../components/Estadio.jsx'
import FolhaNegociar from '../components/FolhaNegociar.jsx'
import FolhaRenovacao from '../components/FolhaRenovacao.jsx'
import Treinador from '../components/Treinador.jsx'
import Roda from '../components/Roda.jsx'
import { SemAtalhos } from '../components/SetasDeTela.jsx'
import Preparacao from '../components/Preparacao.jsx'
import FolhaInferior from '../components/FolhaInferior.jsx'
import LinhaElenco from '../components/LinhaElenco.jsx'
import NegociarMulta from '../components/NegociarMulta.jsx'
import ResumoJogador from '../components/ResumoJogador.jsx'
import SemClube from '../components/SemClube.jsx'
import PedidosAumento from '../components/PedidosAumento.jsx'
import IndicacoesOlheiro from '../components/IndicacoesOlheiro.jsx'
import Vestiario from '../components/Vestiario.jsx'
import { usePendencias } from '../contexts/pendencias.js'
import { useAuth } from '../contexts/auth.js'
import { useToast } from '../contexts/toast.js'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { useNegociar } from '../hooks/useNegociar.jsx'
import { numeroCamisa } from '../lib/camisa.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir, imposto } from '../lib/dados.js'
import { textoFora } from '../lib/disponibilidade.js'
import { data, diasEntre, estaProtegido, moeda, textoProtecao, textoRetorno } from '../lib/formato.js'
import { corDaLiga } from '../lib/roda.js'
import { supabase } from '../lib/supabase.js'
import { buscarHumor, buscarMeuClube, chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import PosBadge from '../components/PosBadge.jsx'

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

export default function MeuClube() {
  const { usuario } = useAuth()
  const { ocupado, executar } = useAcao()
  const negociar = useNegociar()
  // ?renovar=ID: vem do alerta de contrato e já abre a renovação
  const [params, setParams] = useSearchParams()
  const renovando = Number(params.get('renovar')) || null
  const setRenovando = useCallback((id) => setParams(id ? { renovar: String(id) } : {}, { replace: true }), [setParams])
  const fecharRenovacao = useCallback(() => setRenovando(null), [setRenovando])
  // ?amistosos=1: vem do aviso de convite e da roda
  const verAmistosos = params.has('amistosos')
  const fecharAmistosos = useCallback(() => setParams({}, { replace: true }), [setParams])
  const { alertas, atualizar: atualizarAlertas } = usePendencias()
  const avisar = useToast()
  const [negociando, setNegociando] = useState(null)
  const fecharNegociacao = useCallback(() => setNegociando(null), [])
  const [versaoTime, setVersaoTime] = useState(0) // sobe quando alguém é liberado ou não para jogar no sacrifício: o campo relê
  const [versaoBase, setVersaoBase] = useState(0) // sobe quando um garoto indicado entra na base
  // ?jogador=ID: vem do aviso no celular e já abre a página dele
  const pedido = Number(params.get('jogador')) || null
  const [escolhido, setVendo] = useState(null) // jogador com a página aberta
  const vendo = escolhido ?? pedido
  const [ajuste, setAjuste] = useState(null) // janela aberta: 'treino' | 'estadio'
  const fecharAjuste = useCallback(() => setAjuste(null), [])
  const fecharPagina = useCallback(() => {
    setVendo(null)
    if (pedido) setParams({}, { replace: true })
  }, [pedido, setParams])
  const { hoje } = useLiga()

  const buscar = useCallback(async () => ({ data: await buscarMeuClube(usuario.id) }), [usuario.id])

  const { dados, erro, carregando, atualizando, recarregar } = useConsulta(buscar, { guardar: chaves.meuClube })

  const energias = useEnergiaElenco(dados?.meuClube?.id)
  const { dados: humor, recarregar: recarregarHumor } = useConsulta(buscarHumor, { manter: true, guardar: chaves.humor })

  // Aviso que leva ao vestiário (/meu-clube#vestiario), abrindo agora ou já nesta tela. #comissao abre sozinha (Dobra)
  const { hash, key: visita } = useLocation()
  const pronto = Boolean(dados)
  useEffect(() => {
    if (pronto && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [pronto, hash, visita])

  if (carregando)
    return (
      <>
        <SemAtalhos />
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

  // Mesmo prazo da lista de Fim de contrato (contratos_no_fim): 15 meses
  const perto = hoje ? elenco.filter((j) => j.contrato_tipo !== 'emprestimo' && j.contrato_fim && diasEntre(hoje, j.contrato_fim) <= 456).length : 0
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

  // Roda: partes desta tela (#), janelas de ajuste e mercado
  const deptos = Number(parametros.motor_deptos) === 1
  const fora = elenco.filter((j) => disponibilidade?.fora.has(j.id)).length
  const naRoda = [
    { chave: 'escalacao', rotulo: 'Escalação', Icone: ClipboardList, para: '/meu-clube#escalacao' },
    { chave: 'elenco', rotulo: 'Elenco', Icone: UsersRound, para: '/meu-clube#elenco' },
    { chave: 'amistosos', rotulo: 'Amistosos', Icone: Handshake, para: '/meu-clube?amistosos=1', selo: alertas?.amistosos?.length },
    { chave: 'treino', rotulo: 'Treino', Icone: Dumbbell, aoTocar: () => setAjuste('treino') },
    ...(deptos ? [{ chave: 'contratar', rotulo: 'Contratar', Icone: UserPlus, para: '/mercado?aba=sugestoes' }] : []),
    { chave: 'base', rotulo: 'Base', Icone: Sprout, para: '/meu-clube#base' },
    { chave: 'comissao', rotulo: 'Comissão', Icone: Users, para: '/meu-clube#comissao', selo: alertas?.vagas.length },
    { chave: 'estadio', rotulo: 'Estádio', Icone: Landmark, aoTocar: () => setAjuste('estadio') },
    ...(deptos ? [{ chave: 'negociar', rotulo: 'Negociar', Icone: UserMinus, para: '/mercado?aba=sugestoes&ver=negociar' }] : []),
    { chave: 'renovacoes', rotulo: 'Renovações', Icone: FileClock, para: '/mercado?aba=contratos&meus=1', selo: perto },
    { chave: 'financas', rotulo: 'Finanças', Icone: Wallet, para: `/clubes/${meuClube.id}?aba=financas` },
    { chave: 'vestiario', rotulo: 'Vestiário', Icone: Smile, para: '/meu-clube#vestiario', selo: pediramParaSair.length, seloUrgente: true },
    fora > 0
      ? { chave: 'enfermaria', rotulo: 'Desfalques', Icone: UserX, para: '/meu-clube#enfermaria', selo: fora, seloUrgente: true }
      : { chave: 'enfermaria', rotulo: 'Desfalques', Icone: UserX, aoTocar: () => avisar('Ninguém machucado ou suspenso.') },
  ]

  return (
    <section className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      <h2 className="sr-only">Meu Clube: {meuClube.nome}</h2>
      {/* Computador: a roda fica fixa à esquerda e o resto rola à direita */}
      <Roda rotulo="Meu Clube" itens={naRoda} cor={corDaLiga(meuClube.superliga_id)} className="lg:sticky lg:top-[calc(var(--topo)+1rem)]">
        <CentroDoClube clube={meuClube}>
          Rating <b className="text-slate-200 tabular-nums">{meuClube.rating}</b>
        </CentroDoClube>
      </Roda>
      <div className="min-w-0">
      <div id="escalacao" className="mt-4 scroll-mt-[calc(var(--topo)+0.5rem)] lg:mt-0">
        <CampoEscalacao key={meuClube.id} clubeId={meuClube.id} fora={disponibilidade?.fora} energias={energias} podeEditar versao={versaoTime} aoRenovar={setRenovando} aoMudarTime={recarregar} urgentes={pediramParaSair} humores={humores} />
      </div>

      <div id="elenco" className="scroll-mt-[var(--topo)]">
      <SectionTitle>Elenco ({elenco.length})</SectionTitle>
      <BarraFairPlay />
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

      <PedidosAumento aoConcluir={() => { recarregar(); recarregarHumor() }} />
      <Vestiario dados={humor} recarregar={recarregarHumor} aoNegociar={setNegociando} />
      {!disponibilidade && (
        <p className="mt-3 rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">
          Não foi possível carregar lesões e suspensões.
        </p>
      )}
      {disponibilidade && (
        <Enfermaria
          jogadores={elenco}
          fora={disponibilidade.fora}
          aoMudar={() => {
            recarregar()
            setVersaoTime((v) => v + 1)
          }}
        />
      )}

      <IndicacoesOlheiro aoConcluir={() => { recarregar(); setVersaoBase((v) => v + 1) }} />
      <BaseClube
        key={`base-${meuClube.id}-${versaoBase}`}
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

      <Treinador key={`tec-${meuClube.id}`} clubeId={meuClube.id} podeGerir aoMudar={recarregar} />
      </div>
      </div>

      {negociar.folha}
      {aberto && (
        <FolhaInferior titulo={`${camisas.get(aberto.id)} · ${aberto.nome}`} icone={<BandeiraJogador id={aberto.id} className="mr-2" />} aoFechar={fecharPagina} centro larga>
          <ResumoJogador key={aberto.id} jogador={aberto}>
            <div className="mb-4 space-y-2">
              {disponibilidade && <Situacao indisponivel={disponibilidade.fora.get(aberto.id)} cartoes={disponibilidade.cartoes.get(aberto.id)} />}
              {venceLogo(aberto) && <AlertaContrato fim={aberto.contrato_fim} hoje={hoje} emprestimo={aberto.contrato_tipo === 'emprestimo'} />}
              {aVenda.has(aberto.id) && <p className="text-xs font-medium text-sky-300">À venda por {moeda(aVenda.get(aberto.id))}</p>}
              {aberto.contrato_tipo !== 'emprestimo' && <NegociarMulta jogadorId={aberto.id} nome={aberto.nome} aoConcluir={recarregar} />}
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
              ) : aberto.opcao_compra == null ? (
                <button
                  type="button"
                  onClick={() => {
                    fecharPagina()
                    negociar.abrir({ id: aberto.id, nome: aberto.nome })
                  }}
                  className="min-h-11 w-full rounded-lg border border-emerald-500 px-3 text-sm font-semibold text-emerald-400"
                >
                  Tentar comprar do {porId.get(aberto.clube_dono_id)?.nome ?? 'clube dono'}
                </button>
              ) : (
                aberto.opcao_compra != null && (
                  <>
                  {aberto.compra_obrigatoria && (
                    <p className="rounded-lg border border-amber-800 bg-amber-950/50 px-3 py-2 text-sm text-amber-300">
                      Compra obrigatória em {data(aberto.contrato_fim)}: deixe {moeda(Number(aberto.opcao_compra) + imposto(aberto.opcao_compra, parametros.taxa_transferencia_pct))} em caixa. Sem isso ele volta e você paga multa de 20%.
                    </p>
                  )}
                  <button type="button" disabled={ocupado || atualizando} onClick={() => exercer(aberto)} className="min-h-11 w-full rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:opacity-50">
                    {ocupado ? 'Aguarde…' : `${aberto.compra_obrigatoria ? 'Comprar agora' : 'Exercer opção de compra'} (${moeda(aberto.opcao_compra)} + imposto)`}
                  </button>
                  </>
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
      {verAmistosos && (
        <FolhaInferior titulo="Amistosos" aoFechar={fecharAmistosos} centro larga>
          <Amistosos clubeId={meuClube.id} porId={porId} />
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
