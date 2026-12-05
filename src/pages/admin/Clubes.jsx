import { useCallback, useState } from 'react'
import CampoValor from '../../components/CampoValor.jsx'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { exigir } from '../../lib/dados.js'
import { moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscarClubesAdmin() {
  const [clubes, perfis] = await Promise.all([
    supabase.from('clubes').select('id, nome, tipo, dono_id, saldo, preco_base, ativo').order('nome').then(exigir),
    supabase.from('perfis').select('id, apelido').then(exigir),
  ])
  return { data: { clubes, donos: new Map(perfis.map((p) => [p.id, p.apelido])) } }
}

function Formulario({ tipo, clube, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState('')
  const [sentido, setSentido] = useState('somar')
  const [descricao, setDescricao] = useState('')
  const valor = lerValor(texto)
  const caixa = tipo === 'caixa'
  const invalido = valor === null || (caixa && valor === 0)

  function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const pergunta = caixa
      ? `${sentido === 'somar' ? 'Somar' : 'Retirar'} ${moeda(valor)} ${sentido === 'somar' ? 'ao' : 'do'} caixa do ${clube.nome}?`
      : `Definir o preço base do ${clube.nome} em ${moeda(valor)}?`
    if (!window.confirm(pergunta)) return
    executar(
      caixa ? 'admin_ajustar_saldo_clube' : 'admin_definir_preco_clube',
      caixa
        ? { p_clube: clube.id, p_valor: sentido === 'somar' ? valor : -valor, p_descricao: descricao.trim() || null }
        : { p_clube: clube.id, p_preco: valor },
      'Feito!',
      aoConcluir,
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        Caixa {moeda(clube.saldo)} · preço base {moeda(clube.preco_base)}
      </p>
      {caixa && (
        <label className="block text-sm text-slate-300">
          Operação
          <select value={sentido} onChange={(e) => setSentido(e.target.value)} className={campo}>
            <option value="somar">Somar ao caixa</option>
            <option value="retirar">Retirar do caixa</option>
          </select>
        </label>
      )}
      <CampoValor rotulo={caixa ? 'Valor' : 'Novo preço base'} valor={texto} aoMudar={setTexto} />
      {caixa && (
        <label className="block text-sm text-slate-300">
          Descrição (opcional)
          <input type="text" maxLength={120} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={campo} />
        </label>
      )}
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : 'Confirmar'}
      </button>
    </form>
  )
}

function Lista({ clubes, donos, recarregar, atualizando }) {
  const { ocupado, executar } = useAcao()
  const [aberto, setAberto] = useState(null) // { tipo, clubeId }
  const fechar = useCallback(() => setAberto(null), [])
  const clube = clubes.find((c) => c.id === aberto?.clubeId)

  function recalcular() {
    if (!window.confirm('Recalcular o preço base de TODOS os clubes? Preços editados à mão serão substituídos.')) return
    executar('admin_recalcular_precos', {}, 'Preços recalculados!', recarregar)
  }

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <>
      <button type="button" disabled={ocupado || atualizando} onClick={recalcular} className={`${botao} mb-3 w-full py-3 text-sm`}>
        {ocupado ? 'Aguarde…' : 'Recalcular preços'}
      </button>

      <ul className="space-y-2">
        {clubes.map((c) => (
          <li key={c.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <p className="font-medium">{c.nome}</p>
            <p className="text-xs text-slate-400">
              {c.tipo === 'maquina' ? 'Máquina' : 'Humano'} · dono: {c.dono_id ? (donos.get(c.dono_id) ?? '—') : 'nenhum'}
              {!c.ativo && ' · inativo'}
            </p>
            <p className="mt-1 text-sm">
              Caixa <span className="font-semibold text-emerald-400">{moeda(c.saldo)}</span>
            </p>
            <p className="text-sm text-slate-400">Preço base {moeda(c.preco_base)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={atualizando} onClick={() => setAberto({ tipo: 'caixa', clubeId: c.id })} className={botao}>
                Ajustar caixa
              </button>
              <button type="button" disabled={atualizando} onClick={() => setAberto({ tipo: 'preco', clubeId: c.id })} className={botao}>
                Editar preço base
              </button>
            </div>
          </li>
        ))}
      </ul>

      {clube && (
        <FolhaInferior titulo={`${aberto.tipo === 'caixa' ? 'Ajustar caixa' : 'Preço base'}: ${clube.nome}`} aoFechar={fechar}>
          <Formulario key={`${aberto.tipo}-${clube.id}`} tipo={aberto.tipo} clube={clube} aoConcluir={concluir} />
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
