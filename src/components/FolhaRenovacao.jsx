import { useCallback, useState } from 'react'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { useFairPlay } from '../hooks/useFairPlay.js'
import { AVISO_SALARIO, moeda, opcoesTemporada, temporadaInicial, textoContrato } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import { AvisoFairPlay } from './FairPlay.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'
import Idade from './Idade.jsx'

const campo = 'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

function Formulario({ jogador, piso, hoje, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const opcoes = opcoesTemporada(hoje)
  // O banco recusa fim <= contrato atual: essas opções ficam desabilitadas
  const noTeto = opcoes.every((o) => o.fim <= jogador.contrato_fim)
  const [salario, setSalario] = useState(String(Math.max(Number(jogador.salario_mensal), piso)))
  const [temporadas, setTemporadas] = useState(() => temporadaInicial(hoje, jogador.contrato_fim) ?? '')
  const aMais = Number(salario) - Number(jogador.salario_mensal)
  const { fp } = useFairPlay(aMais)
  const motivo = noTeto ? 'Contrato já está no prazo máximo' : null

  function enviar(e) {
    e.preventDefault()
    if (motivo || !temporadas) return
    executar(
      'renovar_contrato',
      { p_jogador: jogador.id, p_salario: Number(salario), p_temporadas: Number(temporadas) },
      `Contrato de ${jogador.nome} renovado!`,
      aoConcluir,
    )
  }

  return (
    // noValidate: o motivo é explicado na própria tela, não no balão do navegador
    <form onSubmit={enviar} noValidate className="space-y-3">
      <p className="text-sm text-slate-400">
        <Idade idade={jogador.idade} posicao={jogador.posicao} className="mr-1.5" />
        {AVISO_SALARIO}. Atual: {moeda(jogador.salario_mensal)}/mês
      </p>
      <label className="block text-sm text-slate-300">
        Novo salário /mês
        <input type="number" inputMode="decimal" min={piso} step="any" value={salario} onChange={(e) => setSalario(e.target.value)} className={campo} />
        <span className="mt-1 block text-xs text-slate-500">
          Mínimo {moeda(piso)} · digitado: {moeda(salario)}
        </span>
      </label>
      {Number(salario) < piso && <p className="text-sm text-amber-300">O salário está abaixo do mínimo.</p>}

      <AvisoFairPlay fp={fp && { ...fp, impedido_ate: null }} aMais={aMais} />
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} apos={jogador.contrato_fim} />
      <p className="text-xs text-slate-400">
        O contrato atual {textoContrato(jogador.contrato_fim, hoje)}. A renovação precisa terminar depois disso.
      </p>
      {motivo && <p role="alert" className="text-sm text-amber-300">{motivo}</p>}
      <p className="text-xs text-slate-500">A multa rescisória é recalculada: soma os salários até o fim do contrato e nunca diminui. Depois de renovar, você tem 28 dias para negociar uma multa maior na ficha dele.</p>

      <button
        type="submit"
        disabled={ocupado || Boolean(motivo) || !temporadas || Number(salario) < piso}
        className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : 'Renovar contrato'}
      </button>
    </form>
  )
}

export default function FolhaRenovacao({ jogador, aoFechar, aoConcluir }) {
  const { hoje, falhou } = useLiga()
  const buscarPiso = useCallback(() => supabase.rpc('piso_salarial', { p_jogador: jogador.id }), [jogador.id])
  const { dados: piso, erro, carregando, recarregar } = useConsulta(buscarPiso)

  let conteudo
  if (carregando) conteudo = <Carregando />
  else if (erro) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!hoje) {
    // A sugestão depende da data da liga
    conteudo = falhou ? (
      <Erro erro={{ message: 'Data da liga indisponível. Tente novamente em alguns minutos.' }} />
    ) : (
      <Carregando />
    )
  } else conteudo = <Formulario jogador={jogador} piso={Number(piso)} hoje={hoje} aoConcluir={aoConcluir} />

  return (
    <FolhaInferior titulo={`Renovar: ${jogador.nome}`} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={aoFechar}>
      {conteudo}
    </FolhaInferior>
  )
}
