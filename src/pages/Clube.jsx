import { BandeiraClube } from '../components/Bandeira.jsx'
import { useCallback, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import ArtilheirosClube from '../components/ArtilheirosClube.jsx'
import BaseClube from '../components/BaseClube.jsx'
import CompeticoesClube from '../components/CompeticoesClube.jsx'
import { ContratacoesClube } from '../components/Contratacoes.jsx'
import { Situacao } from '../components/Disponibilidade.jsx'
import CampoEscalacao from '../components/CampoEscalacao.jsx'
import { Carregando, Erro, Vazio } from '../components/Estado.jsx'
import FinancasClube from '../components/FinancasClube.jsx'
import HistoricoClube from '../components/HistoricoClube.jsx'
import JogadorCard from '../components/JogadorCard.jsx'
import Treinador from '../components/Treinador.jsx'
import ProximosJogos from '../components/ProximosJogos.jsx'
import UltimosResultados from '../components/UltimosResultados.jsx'
import { useAuth } from '../contexts/auth.js'
import { useLiga } from '../contexts/liga.js'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import { textoDeJogos, useEnergiaElenco } from '../hooks/useEnergiaElenco.js'
import { useSuperligas } from '../hooks/useSuperligas.js'
import { numeroCamisa } from '../lib/camisa.js'
import { buscarCopasDoClube, comRotuloDeCopa } from '../lib/copas.js'
import { buscarDisponibilidade } from '../lib/disponibilidade.js'
import { AVISO_SALARIO, moeda, textoContrato, textoRetorno } from '../lib/formato.js'
import { buscarArtilhariaDoClube } from '../lib/gols.js'
import { buscarResultados, dataHoraJogo, ultimosResultados } from '../lib/partidas.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { comCaixa, ordemDoCaixa, rotuloDoCaixa } from '../lib/caixa.js'
import Card from '../components/ui/Card.jsx'
import SectionTitle from '../components/ui/SectionTitle.jsx'
import Stat from '../components/ui/Stat.jsx'

export default function Clube() {
  const { id } = useParams()
  const { hoje } = useLiga()
  const { usuario } = useAuth()
  const { admin } = useEhAdmin()
  const [params] = useSearchParams()
  const [aba, setAba] = useState(() => (params.get('aba') === 'financas' ? 'financas' : 'geral')) // o Meu Clube abre direto em ?aba=financas

  const buscar = useCallback(async () => {
    const [clube, elenco, partidas, nomes, caixas] = await Promise.all([
      supabase.from('clubes').select('id, nome, rating, dono_id, nivel, superliga_id').eq('id', id).maybeSingle(),
      supabase.from('elenco_atual').select('*').eq('clube_id', id).order('nota', { ascending: false }).order('nome'),
      buscarResultados(Number(id) || -1).then(comRotuloDeCopa),
      supabase.from('clubes').select('id, nome'),
      supabase.rpc('clubes_caixa'),
    ])
    // Se a leitura de lesões falhar, o resto da página continua funcionando
    const disponibilidade = await buscarDisponibilidade((elenco.data ?? []).map((j) => j.id)).catch(() => null)
    return {
      data: {
        disponibilidade,
        // Se a leitura do caixa falhar, só não mostra a situação
        clube: clube.data && comCaixa([clube.data], caixas.data ?? [])[0],
        elenco: elenco.data,
        resultados: ultimosResultados(partidas, Number(id)),
        nomes: new Map((nomes.data ?? []).map((c) => [c.id, c.nome])),
      },
      error: clube.error ?? elenco.error ?? nomes.error,
    }
  }, [id])

  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  // Uma busca só: alimenta o top 5 e o G/A de cada jogador do elenco
  const buscarNumeros = useCallback(async () => ({ data: await buscarArtilhariaDoClube(Number(id) || -1) }), [id])
  const artilharia = useConsulta(buscarNumeros)
  const { textoDoClube } = useSuperligas()
  const energias = useEnergiaElenco(Number(id) || null)
  const buscarCopas = useCallback(async () => ({ data: await buscarCopasDoClube(Number(id) || -1) }), [id])
  const copas = useConsulta(buscarCopas)
  const porJogador = new Map((artilharia.dados ?? []).map((l) => [l.jogador_id, l]))
  // Enquanto não carregou (ou se falhou), não mostra zeros que podem ser falsos
  const numeros = (jogadorId) =>
    artilharia.dados ? [['G/A', `${porJogador.get(jogadorId)?.gols ?? 0}/${porJogador.get(jogadorId)?.assistencias ?? 0}`]] : []

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados.clube) conteudo = <Vazio>Clube não encontrado.</Vazio>
  else {
    const { clube, elenco, resultados, nomes, disponibilidade } = dados
    const camisas = numeroCamisa(elenco)
    const fora = [...(disponibilidade?.fora.values() ?? [])]
    const lesionados = fora.filter((i) => i.motivo === 'lesao').length
    const suspensos = fora.length - lesionados
    // Só decide o que aparece; quem barra de verdade é a função financas_clube no banco.
    // O admin também joga: as finanças de clube com outro dono só abrem em Admin > Clubes
    const podeVerFinancas = clube.dono_id === usuario.id || (admin && !clube.dono_id)
    const naFinancas = podeVerFinancas && aba === 'financas'
    conteudo = (
      <>
        <div className={naFinancas ? '' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)] lg:grid-rows-[auto_1fr] lg:gap-x-6'}>
        <div className="min-w-0">
        <Card className="p-4">
          <h2 className="text-2xl font-bold">
            <BandeiraClube id={clube.id} className="mr-2" />
            {clube.nome}
          </h2>
          {clube.nivel && <p className="text-xs text-slate-400">{textoDoClube(clube)}</p>}
          <div className="mt-2 flex gap-6 sm:mt-3">
            {clube.saldo != null ? <Stat rotulo="Saldo" valor={moeda(clube.saldo)} destaque /> : clube.faixa && <Stat rotulo="Caixa, diz a imprensa" valor={rotuloDoCaixa(clube.faixa)} destaque={ordemDoCaixa(clube.faixa) >= 3} />}
            <Stat rotulo="Rating" valor={clube.rating} />
          </div>
          {disponibilidade ? (
            <p className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded bg-red-950 px-2 py-0.5 text-red-300">
                {lesionados} {lesionados === 1 ? 'lesionado' : 'lesionados'}
              </span>
              <span className="rounded bg-amber-950 px-2 py-0.5 text-amber-300">
                {suspensos} {suspensos === 1 ? 'suspenso' : 'suspensos'}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-xs text-amber-300">Não foi possível carregar lesões e suspensões.</p>
          )}
        </Card>

        {podeVerFinancas && (
          <div className="mt-3">
            <Abas
              opcoes={[
                ['geral', 'Visão geral'],
                ['financas', 'Finanças'],
              ]}
              ativa={aba}
              aoMudar={setAba}
            />
          </div>
        )}

        {naFinancas && <FinancasClube key={clube.id} clubeId={clube.id} />}
        </div>

        {!naFinancas && (
          <>
            {/* O time aparece logo: ao lado no computador, embaixo do cabeçalho no celular */}
            <div className="mt-4 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
              <CampoEscalacao key={clube.id} clubeId={clube.id} fora={disponibilidade?.fora} energias={energias} />
            </div>

            <div className="min-w-0 lg:col-start-1">
            <Treinador key={`tec-${clube.id}`} clubeId={clube.id} />
            <CompeticoesClube
              consulta={copas}
              liga={clube.nivel ? textoDoClube(clube) : ''}
              destinoLiga={`/liga?liga=${clube.superliga_id}&div=${clube.nivel}`}
            />

            <ProximosJogos
              key={clube.id}
              clubeId={clube.id}
              nomes={nomes}
              liga={clube.nivel ? textoDoClube(clube) : ''}
              copas={copas.dados?.atuais ?? []}
            />

            <SectionTitle>Últimos 5 resultados</SectionTitle>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <UltimosResultados resultados={resultados} />
              {resultados.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-slate-500">
                  {resultados.map((r) => (
                    <li key={r.id}>
                      {dataHoraJogo(r.quando)} · contra {nomes.get(r.adversarioId) ?? '—'}
                      {r.rotulo && ` · ${r.rotulo}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <ArtilheirosClube consulta={artilharia} />

            <ContratacoesClube clubeId={clube.id} />

            <HistoricoClube clubeId={clube.id} superligaId={clube.superliga_id} copas={copas.dados?.historico ?? []} />
            </div>
          </>
        )}
        </div>

        {!naFinancas && (
          <>
            <SectionTitle>Elenco ({elenco.length})</SectionTitle>
            <p className="mb-2 text-xs text-slate-500">{AVISO_SALARIO}.</p>
            {elenco.length === 0 ? (
              <Vazio>Este clube não tem jogadores.</Vazio>
            ) : (
              <ul className="space-y-2 xl:grid xl:grid-cols-2 xl:gap-3 xl:space-y-0">
                {elenco.map((jogador) => (
                  <JogadorCard
                    key={jogador.id}
                    jogador={jogador}
                    negociar
                    numero={camisas.get(jogador.id)}
                    energia={energias.get(jogador.id)?.energia}
                    fora={disponibilidade?.fora.has(jogador.id)}
                    situacao={
                      disponibilidade && (
                        <Situacao indisponivel={disponibilidade.fora.get(jogador.id)} cartoes={disponibilidade.cartoes.get(jogador.id)} />
                      )
                    }
                    detalhes={[
                      ...textoDeJogos(energias.get(jogador.id)),
                      ...numeros(jogador.id),
                      jogador.contrato_tipo === 'emprestimo'
                        ? ['Empréstimo', `retorna ${textoRetorno(jogador.contrato_fim, hoje)}`]
                        : ['Contrato', textoContrato(jogador.contrato_fim, hoje)],
                      ['Salário', `${moeda(jogador.salario_mensal)}/mês`],
                    ]}
                  />
                ))}
              </ul>
            )}

            <BaseClube key={`base-${clube.id}`} clubeId={clube.id} />
          </>
        )}
      </>
    )
  }

  return (
    <section>
      <Link to="/clubes" className="mb-3 inline-block text-sm text-slate-400">← Clubes</Link>
      {conteudo}
    </section>
  )
}
