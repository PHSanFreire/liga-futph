import { useCallback, useState } from 'react'
import CampoValor from '../../components/CampoValor.jsx'
import FinancasClube from '../../components/FinancasClube.jsx'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { confirmar } from '../../lib/confirmar.js'
import { exigir } from '../../lib/dados.js'
import { moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscarClubesAdmin() {
  const [clubes, perfis, caixas] = await Promise.all([
    supabase.from('clubes').select('id, nome, tipo, dono_id, ativo').order('nome').then(exigir),
    supabase.from('perfis').select('id, apelido').then(exigir),
    supabase.rpc('admin_clubes_caixa').then(exigir),
  ])
  const saldos = new Map(caixas.map((c) => [c.clube_id, c.saldo]))
  return { data: { clubes: clubes.map((c) => ({ ...c, saldo: saldos.get(c.id) })), donos: new Map(perfis.map((p) => [p.id, p.apelido])) } }
}

function Formulario({ clube, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState('')
  const [sentido, setSentido] = useState('somar')
  const [descricao, setDescricao] = useState('')
  const valor = lerValor(texto)
  const invalido = valor === null || valor === 0

  async function enviar(e) {
    e.preventDefault()
    if (invalido) return
    if (!(await confirmar(`${sentido === 'somar' ? 'Somar' : 'Retirar'} ${moeda(valor)} ${sentido === 'somar' ? 'ao' : 'do'} caixa do ${clube.nome}?`))) return
    executar(
      'admin_ajustar_saldo_clube',
      { p_clube: clube.id, p_valor: sentido === 'somar' ? valor : -valor, p_descricao: descricao.trim() || null },
      'Feito!',
      aoConcluir,
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">Caixa {moeda(clube.saldo)}</p>
      <label className="block text-sm text-slate-300">
        Operação
        <select value={sentido} onChange={(e) => setSentido(e.target.value)} className={campo}>
          <option value="somar">Somar ao caixa</option>
          <option value="retirar">Retirar do caixa</option>
        </select>
      </label>
      <CampoValor rotulo="Valor" valor={texto} aoMudar={setTexto} />
      <label className="block text-sm text-slate-300">
        Descrição (opcional)
        <input type="text" maxLength={120} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={campo} />
      </label>
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : 'Confirmar'}
      </button>
    </form>
  )
}

function Lista({ clubes, donos, recarregar, atualizando }) {
  const [abertoId, setAbertoId] = useState(null)
  const fechar = useCallback(() => setAbertoId(null), [])
  const clube = clubes.find((c) => c.id === abertoId)
  const [extratoId, setExtratoId] = useState(null)
  const fecharExtrato = useCallback(() => setExtratoId(null), [])
  const doExtrato = clubes.find((c) => c.id === extratoId)

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <>
      <ul className="space-y-2">
        {clubes.map((c) => (
          <li key={c.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <p className="font-medium">{c.nome}</p>
            <p className="text-xs text-slate-400">
              {c.tipo === 'maquina' ? 'Máquina' : 'Humano'} · dono: {c.dono_id ? (donos.get(c.dono_id) ?? '—') : 'nenhum'}
              {!c.ativo && ' · inativo'}
            </p>
            <p className="mt-1 text-sm">
              Caixa <span className="font-semibold text-success-400">{moeda(c.saldo)}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={atualizando} onClick={() => setAbertoId(c.id)} className={botao}>
                Ajustar caixa
              </button>
              <button type="button" onClick={() => setExtratoId(c.id)} className={botao}>
                Ver finanças
              </button>
            </div>
          </li>
        ))}
      </ul>

      {doExtrato && (
        <FolhaInferior titulo={`Finanças: ${doExtrato.nome}`} aoFechar={fecharExtrato} centro larga>
          <FinancasClube key={doExtrato.id} clubeId={doExtrato.id} />
        </FolhaInferior>
      )}

      {clube && (
        <FolhaInferior titulo={`Ajustar caixa: ${clube.nome}`} aoFechar={fechar}>
          <Formulario key={clube.id} clube={clube} aoConcluir={concluir} />
        </FolhaInferior>
      )}
    </>
  )
}

export default function Clubes() {
  return (
    <Secao consulta={buscarClubesAdmin}>
      {(dados, recarregar, atualizando) => <Lista {...dados} recarregar={recarregar} atualizando={atualizando} />}
    </Secao>
  )
}
