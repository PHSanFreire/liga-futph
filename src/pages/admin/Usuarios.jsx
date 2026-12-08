import { useCallback, useState } from 'react'
import CampoValor from '../../components/CampoValor.jsx'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { exigir } from '../../lib/dados.js'
import { dataLocal, moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscarUsuarios() {
  const [usuarios, livres] = await Promise.all([
    supabase.rpc('admin_listar_usuarios').then(exigir),
    supabase.from('clubes').select('id, nome').eq('tipo', 'maquina').eq('ativo', true).order('nome').then(exigir),
  ])
  return { data: { usuarios, livres } }
}

const titulos = {
  injetar: 'Injetar na carteira',
  retirar: 'Retirar da carteira',
  definir: 'Definir saldo da carteira',
  atribuir: 'Atribuir clube',
  liberar: 'Liberar clube',
}

function Formulario({ tipo, usuario, livres, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState('')
  const [descricao, setDescricao] = useState('')
  const [clubeId, setClubeId] = useState('')
  const valor = lerValor(texto)
  const nome = usuario.apelido

  const dinheiro = ['injetar', 'retirar', 'definir'].includes(tipo)
  const valorOpcional = tipo === 'atribuir' || tipo === 'liberar'
  let invalido = false
  if (dinheiro) invalido = valor === null || (tipo !== 'definir' && valor === 0)
  if (valorOpcional) invalido = texto !== '' && valor === null
  if (tipo === 'atribuir' && !clubeId) invalido = true

  function montar() {
    const descricaoFinal = descricao.trim() || null
    // Caixa vazio = deixa o banco usar o padrão dele
    const caixa = texto === '' ? {} : { p_saldo_clube: valor }

    if (tipo === 'definir') {
      return ['admin_definir_carteira', { p_perfil: usuario.perfil_id, p_saldo: valor, p_descricao: descricaoFinal }, `Definir a carteira de ${nome} em ${moeda(valor)}?`]
    }
    if (tipo === 'atribuir') {
      const clube = livres.find((c) => c.id === Number(clubeId))
      return ['admin_atribuir_clube', { p_clube: clube.id, p_perfil: usuario.perfil_id, ...caixa }, `Entregar o ${clube.nome} a ${nome} com caixa de ${moeda(texto === '' ? 0 : valor)}?`]
    }
    if (tipo === 'liberar') {
      return ['admin_liberar_clube', { p_clube: usuario.clube_id, ...caixa }, `Tirar o ${usuario.clube_nome} de ${nome}? O caixa do clube será ${texto === '' ? 'o padrão do banco' : moeda(valor)}.`]
    }
    const assinado = tipo === 'retirar' ? -valor : valor
    return [
      'admin_ajustar_carteira',
      { p_perfil: usuario.perfil_id, p_valor: assinado, p_descricao: descricaoFinal },
      `${tipo === 'retirar' ? 'Retirar' : 'Injetar'} ${moeda(valor)} ${tipo === 'retirar' ? 'da' : 'na'} carteira de ${nome}?`,
    ]
  }

  function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const [funcao, parametros, pergunta] = montar()
    if (!window.confirm(pergunta)) return
    executar(funcao, parametros, 'Feito!', aoConcluir)
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        {nome} · carteira {moeda(usuario.saldo)} · {usuario.clube_nome ?? 'sem clube'}
      </p>

      {tipo === 'atribuir' && (
        <label className="block text-sm text-slate-300">
          Clube
          <select value={clubeId} onChange={(e) => setClubeId(e.target.value)} className={campo}>
            <option value="">Selecione…</option>
            {livres.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </label>
      )}

      <CampoValor
        rotulo={tipo === 'atribuir' ? 'Caixa inicial do clube (opcional)' : tipo === 'liberar' ? 'Caixa do clube liberado (opcional)' : 'Valor'}
        valor={texto}
        aoMudar={setTexto}
        dica={tipo === 'atribuir' ? 'Vazio = caixa zero' : tipo === 'liberar' ? 'Vazio = padrão do banco (1 bi)' : undefined}
      />

      {dinheiro && (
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

function Lista({ usuarios, livres, recarregar, atualizando }) {
  const [aberto, setAberto] = useState(null) // { tipo, perfilId }
  const fechar = useCallback(() => setAberto(null), [])
  const usuario = usuarios.find((u) => u.perfil_id === aberto?.perfilId)

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <>
      <ul className="space-y-2">
        {usuarios.map((u) => (
          <li key={u.perfil_id} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <p className="font-medium">
              {u.apelido}
              {u.admin && <span className="ml-2 rounded bg-sky-950 px-1.5 py-0.5 text-xs text-sky-300">admin</span>}
            </p>
            <p className="text-xs break-all text-slate-500">{u.email}</p>
            <p className="mt-1 text-sm">
              Carteira <span className="font-semibold text-success-400">{moeda(u.saldo)}</span>
            </p>
            <p className="text-xs text-slate-400">
              {u.clube_nome ?? 'sem clube'} · cadastro em {dataLocal(u.criado_em)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ['injetar', 'Injetar'],
                ['retirar', 'Retirar'],
                ['definir', 'Definir saldo'],
                u.clube_id ? ['liberar', 'Liberar clube'] : ['atribuir', 'Atribuir clube'],
              ].map(([tipo, rotulo]) => (
                <button key={tipo} type="button" disabled={atualizando} onClick={() => setAberto({ tipo, perfilId: u.perfil_id })} className={botao}>
                  {rotulo}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {usuario && (
        <FolhaInferior titulo={titulos[aberto.tipo]} aoFechar={fechar}>
          <Formulario key={`${aberto.tipo}-${usuario.perfil_id}`} tipo={aberto.tipo} usuario={usuario} livres={livres} aoConcluir={concluir} />
        </FolhaInferior>
      )}
    </>
  )
}

export default function Usuarios() {
  return (
    <Secao consulta={buscarUsuarios}>
      {(dados, recarregar, atualizando) => <Lista {...dados} recarregar={recarregar} atualizando={atualizando} />}
    </Secao>
  )
}
