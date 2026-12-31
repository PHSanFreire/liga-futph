import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiga } from '../contexts/liga.js'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda, textoContrato } from '../lib/formato.js'
import { momentos, textoDoBonus, textoDoErro } from '../lib/staff.js'
import { buscarStaff, chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'
import Bandeira from './Bandeira.jsx'
import Departamentos from './Departamentos.jsx'
import Dobra from './Dobra.jsx'
import EstiloTreinador from './EstiloTreinador.jsx'
import RenovarStaff from './RenovarStaff.jsx'
import NotaBadge from './ui/NotaBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const botao = 'flex min-h-11 flex-1 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-semibold disabled:opacity-50'

// Treinador do clube, com o efeito dele no time. Só aparece com a comissão técnica ligada no banco.
// Vem fechada numa linha: o toque (ou #comissao) abre. podeGerir: mostra trocar, renovar e demitir (dono do clube). aoMudar: recarrega a tela (saldo, escalação).
export default function Treinador({ clubeId, podeGerir = false, aoMudar }) {
  const { hoje } = useLiga()
  const { ocupado, executar } = useAcao()
  const [renovando, setRenovando] = useState(false)
  const fechar = useCallback(() => setRenovando(false), [])
  const buscar = useCallback(() => buscarStaff(clubeId), [clubeId])
  const { dados, recarregar } = useConsulta(buscar, { guardar: chaves.staff(clubeId) })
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

  const conteudo = (
    <section>
      <SectionTitle className="mt-3 mb-2">Treinador</SectionTitle>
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
                {podeGerir && t.multa_meses && <span>Multa {moeda(t.multa)}</span>}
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
      {renovando && t && <RenovarStaff pessoa={t} hoje={hoje} aoFechar={fechar} aoConcluir={concluir} />}
      {dados.deptos && <Departamentos lista={[...dados.deptos, ...(dados.deptos_novos ?? [])]} olheiros={dados.olheiros} olheirosMax={dados.olheiros_max} podeGerir={podeGerir} aoMudar={concluir} />}
    </section>
  )
  return (
    <Dobra titulo={dados.deptos ? 'Treinador e departamentos' : 'Treinador'} ancora="comissao" className={podeGerir ? 'mt-5' : 'my-3'}>
      <div className="px-3 pb-3">{conteudo}</div>
    </Dobra>
  )
}
