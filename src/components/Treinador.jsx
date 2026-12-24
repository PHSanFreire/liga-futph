import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda, opcoesTemporada, temporadaInicial, textoContrato } from '../lib/formato.js'
import { momentos, textoDoBonus, textoDoErro } from '../lib/staff.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Bandeira from './Bandeira.jsx'
import EstiloTreinador from './EstiloTreinador.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'flex min-h-11 flex-1 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-50'

function Renovacao({ treinador, hoje, aoFechar, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [temporadas, setTemporadas] = useState(() => temporadaInicial(hoje, treinador.contrato_fim) ?? '')
  const noTeto = opcoesTemporada(hoje).every((o) => o.fim <= treinador.contrato_fim)
  return (
    <FolhaInferior titulo={`Renovar: ${treinador.nome}`} aoFechar={aoFechar}>
      <p className="text-sm text-slate-400">
        O salário passa de {moeda(treinador.salario)} para <b className="text-slate-100">{moeda(treinador.salario_renovacao)}/mês</b>, conforme a qualidade de hoje.
      </p>
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} apos={treinador.contrato_fim} />
      {noTeto && <p className="text-sm text-amber-300">O contrato já está no prazo máximo.</p>}
      <button
        type="button"
        disabled={ocupado || noTeto || !temporadas}
        onClick={() => executar('renovar_staff', { p_staff: treinador.id, p_temporadas: Number(temporadas) }, `Contrato de ${treinador.nome} renovado!`, aoConcluir)}
        className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : 'Renovar contrato'}
      </button>
    </FolhaInferior>
  )
}

// Treinador do clube, com o efeito dele no time. Só aparece com a comissão técnica ligada no banco.
// podeGerir: mostra trocar, renovar e demitir (dono do clube). aoMudar: recarrega a tela (saldo, escalação).
export default function Treinador({ clubeId, podeGerir = false, aoMudar }) {
  const { hoje } = useLiga()
  const { ocupado, executar } = useAcao()
  const [renovando, setRenovando] = useState(false)
  const fechar = useCallback(() => setRenovando(false), [])
  const buscar = useCallback(() => supabase.rpc('staff_clube', { p_clube: clubeId }), [clubeId])
  const { dados, recarregar } = useConsulta(buscar)
  if (!dados?.ativo) return null

  const t = dados.treinador
  const [momento, cor] = momentos[t?.momento] ?? momentos.normal
  function concluir() {
    fechar()
    recarregar()
    aoMudar?.()
  }
  async function demitir() {
    if (!(await confirmar(`Demitir ${t.nome}? A rescisão custa ${moeda(t.rescisao)}. Até contratar outro, um interino fraco comanda o time.`, { perigo: true }))) return
    executar('demitir_staff', { p_staff: t.id }, `${t.nome} foi demitido.`, concluir)
  }

  return (
    <section>
      <SectionTitle>Treinador</SectionTitle>
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        {t ? (
          <div className="flex items-center gap-3">
            <NotaBadge nota={t.qualidade} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-medium">
                <Bandeira codigo={t.cod} />
                <span className="min-w-0 truncate">{t.nome}</span>
              </p>
              <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
                {t.idade != null && <span>{t.idade} anos</span>}
                <span className={`font-semibold ${cor}`}>{momento}</span>
                {t.ex_jogador_id && <Link to={`/jogadores?jogador=${t.ex_jogador_id}`} className="text-emerald-400">Ex-jogador</Link>}
              </p>
              <p className="flex flex-wrap gap-x-3 text-xs text-slate-400">
                <span>Salário: {moeda(t.salario)}/mês</span>
                <span>Contrato {textoContrato(t.contrato_fim, hoje)}</span>
                <span>No clube desde {data(t.desde)}</span>
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-amber-300">Sem treinador. Um interino fraco comanda o time até você contratar outro.</p>
        )}
        {t && <EstiloTreinador t={t} className="mt-3" />}
        <ul className="mt-3 space-y-1 border-t border-slate-800 pt-3 text-sm">
          <li className={Number(dados.bonus) < -0.05 ? 'text-red-400' : Number(dados.bonus) > 0.05 ? 'text-success-400' : 'text-slate-300'}>{textoDoBonus(dados.bonus)}</li>
          <li className={Number(dados.erro) >= 1.5 ? 'text-red-400' : 'text-slate-300'}>{textoDoErro(dados.erro)}</li>
          {t?.formacao &&
            (dados.entrosado ? (
              <li className="text-success-400">O time joga na formação dele: +0,25 ponto por jogador</li>
            ) : (
              <li className="text-slate-300">Se o time jogar no {t.formacao}, rende +0,25 ponto por jogador</li>
            ))}
        </ul>
        {podeGerir && (
          <>
            <p className="mt-1 text-xs text-slate-500">Quando você mesmo escala, os erros dele só pesam nas substituições.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/mercado?aba=treinadores" className={`${botao} text-emerald-400`}>{t ? 'Trocar' : 'Contratar'}</Link>
              {t && (
                <>
                  <button type="button" disabled={ocupado || !hoje} onClick={() => setRenovando(true)} className={botao}>Renovar</button>
                  <button type="button" disabled={ocupado} onClick={demitir} className={`${botao} text-red-400`}>Demitir</button>
                </>
              )}
            </div>
          </>
        )}
      </div>
      {renovando && t && <Renovacao treinador={t} hoje={hoje} aoFechar={fechar} aoConcluir={concluir} />}
    </section>
  )
}
