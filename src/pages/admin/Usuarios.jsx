import { useCallback, useState } from 'react'
import EnviarLink from '../../components/EnviarLink.jsx'
import CampoValor from '../../components/CampoValor.jsx'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { useRpc } from '../../hooks/useRpc.js'
import { useToast } from '../../contexts/toast.js'
import { confirmar } from '../../lib/confirmar.js'
import { mensagemDeSenha } from '../../lib/convites.js'
import { exigir } from '../../lib/dados.js'
import { dataLocal, moeda, qtdRake } from '../../lib/formato.js'
import { lerRake } from '../../lib/rake.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscarUsuarios() {
  const [listaUsuarios, carteiras, livres] = await Promise.all([
    supabase.rpc('admin_listar_usuarios').then(exigir),
    supabase.from('carteiras').select('perfil_id, rake_saldo').then(exigir),
    supabase.from('clubes').select('id, nome').eq('tipo', 'maquina').eq('ativo', true).order('nome').then(exigir),
  ])
  const rakePor = new Map(carteiras.map((c) => [c.perfil_id, Number(c.rake_saldo ?? 0)]))
  const usuarios = listaUsuarios.map((u) => ({ ...u, rake_saldo: rakePor.get(u.perfil_id) ?? 0 }))
  return { data: { usuarios, livres } }
}

const titulos = {
  deposito: 'Adicionar rake',
  saque: 'Retirar rake',
  atribuir: 'Atribuir clube',
  liberar: 'Liberar clube',
  senha: 'Nova senha',
}

// Quem esqueceu a senha recebe um link de 24 horas para criar outra. O admin nunca vê a senha
function NovaSenha({ usuario }) {
  const { ocupado, erro, chamar } = useRpc()
  const [link, setLink] = useState(null)

  async function gerar() {
    const r = await chamar('admin_gerar_nova_senha', { p_perfil: usuario.perfil_id })
    if (r) setLink(r.data)
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-400">
        {usuario.apelido} vai criar outra senha por um link que vale 24 horas. A senha de hoje continua valendo até lá. Mande só para ele: quem abrir o link consegue entrar na conta.
      </p>
      {link ? (
        <EnviarLink titulo={`Mandar para ${link.apelido} (usuário: ${link.usuario})`} token={link.token} whatsapp={link.whatsapp} assunto="Nova senha da Liga FutPH" mensagem={mensagemDeSenha(link.apelido, link.usuario, link.token)} />
      ) : (
        <button type="button" disabled={ocupado} onClick={gerar} className={botaoPrincipal}>
          {ocupado ? 'Aguarde…' : 'Gerar link'}
        </button>
      )}
      {erro && <p role="alert" className="rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{erro}</p>}
    </div>
  )
}

// Adicionar ou retirar rake: o erro do banco aparece na própria tela
function FormularioRake({ tipo, usuario, aoConcluir }) {
  const avisar = useToast()
  const { ocupado, erro, chamar } = useRpc()
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const saque = tipo === 'saque'
  const rake = lerRake(texto)
  const invalido = rake === null || rake <= 0

  async function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const pergunta = saque
      ? `Retirar ${qtdRake(rake)} rake de ${usuario.apelido}? Sai do saldo dele.`
      : `Adicionar ${qtdRake(rake)} rake ao saldo de ${usuario.apelido}? Ele troca por ₵ sozinho.`
    if (!(await confirmar(pergunta))) return
    const r = await chamar(saque ? 'admin_rake_saque' : 'admin_rake_deposito', { p_perfil: usuario.perfil_id, p_rake: rake, p_motivo: motivo.trim() || null })
    if (!r) return
    avisar(`${saque ? 'Retirada registrada' : 'Depósito registrado'}. Saldo em rake: ${qtdRake(r.data?.rake_saldo)}.`)
    aoConcluir()
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        {usuario.apelido} · <span className="font-semibold text-slate-200">{qtdRake(usuario.rake_saldo)} rake</span> · carteira {moeda(usuario.saldo)}
      </p>
      <label className="block text-sm text-slate-300">
        Rake {saque ? 'a retirar' : 'a adicionar'}
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: 10 ou 0,5" className={campo} />
        {texto !== '' && rake === null && <span className="mt-1 block text-xs text-amber-300">Valor não reconhecido (até 4 casas decimais).</span>}
        {rake !== null && rake <= 0 && <span className="mt-1 block text-xs text-amber-300">O valor precisa ser maior que zero.</span>}
      </label>
      <label className="block text-sm text-slate-300">
        Motivo (opcional)
        <input type="text" maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo} />
      </label>
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : saque ? 'Retirar rake' : 'Adicionar rake'}
      </button>
      {erro && <p role="alert" className="rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{erro}</p>}
    </form>
  )
}

function Formulario({ tipo, usuario, livres, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState('')
  const [clubeId, setClubeId] = useState('')
  const valor = lerValor(texto)
  const nome = usuario.apelido

  const valorOpcional = tipo === 'atribuir' || tipo === 'liberar'
  let invalido = false
  if (valorOpcional) invalido = texto !== '' && valor === null
  if (tipo === 'atribuir' && !clubeId) invalido = true

  function montar() {
    // Caixa vazio = deixa o banco usar o padrão dele
    const caixa = texto === '' ? {} : { p_saldo_clube: valor }

    if (tipo === 'atribuir') {
      const clube = livres.find((c) => c.id === Number(clubeId))
      return ['admin_atribuir_clube', { p_clube: clube.id, p_perfil: usuario.perfil_id, ...caixa }, `Entregar o ${clube.nome} a ${nome} com caixa de ${moeda(texto === '' ? 0 : valor)}?`]
    }
    if (tipo === 'liberar') {
      return ['admin_liberar_clube', { p_clube: usuario.clube_id, ...caixa }, `Tirar o ${usuario.clube_nome} de ${nome}? O caixa do clube será ${texto === '' ? 'o padrão do banco' : moeda(valor)}.`]
    }
    throw new Error(`Ação desconhecida: ${tipo}`)
  }

  async function enviar(e) {
    e.preventDefault()
    if (invalido) return
    const [funcao, parametros, pergunta] = montar()
    if (!(await confirmar(pergunta, { perigo: tipo === 'liberar' }))) return
    executar(funcao, parametros, 'Feito!', aoConcluir)
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-sm text-slate-400">
        {nome} · {qtdRake(usuario.rake_saldo)} rake · carteira {moeda(usuario.saldo)} · {usuario.clube_nome ?? 'sem clube'}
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
              Rake <span className="font-semibold">{qtdRake(u.rake_saldo)}</span> · Carteira <span className="font-semibold text-success-400">{moeda(u.saldo)}</span>
            </p>
            <p className="text-xs text-slate-400">
              {u.clube_nome ?? 'sem clube'} · cadastro em {dataLocal(u.criado_em)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ['deposito', 'Adicionar rake'],
                ['saque', 'Retirar rake'],
                u.clube_id ? ['liberar', 'Liberar clube'] : ['atribuir', 'Atribuir clube'],
                ...(u.admin ? [] : [['senha', 'Nova senha']]),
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
          {aberto.tipo === 'senha' ? (
            <NovaSenha key={`senha-${usuario.perfil_id}`} usuario={usuario} />
          ) : ['deposito', 'saque'].includes(aberto.tipo) ? (
            <FormularioRake key={`${aberto.tipo}-${usuario.perfil_id}`} tipo={aberto.tipo} usuario={usuario} aoConcluir={concluir} />
          ) : (
            <Formulario key={`${aberto.tipo}-${usuario.perfil_id}`} tipo={aberto.tipo} usuario={usuario} livres={livres} aoConcluir={concluir} />
          )}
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
