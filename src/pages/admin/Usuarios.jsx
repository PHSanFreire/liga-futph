import { ArrowDownLeft, ArrowUpRight, ChevronRight, Coins, KeyRound, Shield, ShieldOff, UserPlus } from 'lucide-react'
import { useCallback, useState } from 'react'
import CampoValor from '../../components/CampoValor.jsx'
import EnviarLink from '../../components/EnviarLink.jsx'
import Escudo from '../../components/Escudo.jsx'
import FolhaInferior from '../../components/FolhaInferior.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Stat from '../../components/ui/Stat.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { useRpc } from '../../hooks/useRpc.js'
import { confirmar } from '../../lib/confirmar.js'
import { mensagemDeSenha } from '../../lib/convites.js'
import { exigir } from '../../lib/dados.js'
import { dataLocal, moeda, qtdRake } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botaoPrincipal, campo, Secao } from './comum.jsx'
import { DarEurofic, MexerRake, RetirarEurofic } from './entregas.jsx'

async function buscarUsuarios() {
  const [carteira, livres] = await Promise.all([
    supabase.rpc('admin_carteira').then(exigir),
    supabase.from('clubes').select('id, nome').eq('tipo', 'maquina').eq('ativo', true).order('nome').then(exigir),
  ])
  return { data: { usuarios: carteira.jogadores, reserva: carteira.reserva, livres } }
}

const titulos = {
  dar: 'Dar Eurofic',
  retirar: 'Retirar Eurofic',
  deposito: 'Dar rake',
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

// Inicial do apelido numa bolinha
const Bolinha = ({ nome, className = 'size-10 text-base' }) => (
  <span aria-hidden="true" className={`font-display flex shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-950 font-bold text-emerald-400 ${className}`}>
    {nome.trim().charAt(0).toUpperCase()}
  </span>
)

function Selo({ usuario: u }) {
  if (u.admin) return <span className="shrink-0 rounded bg-sky-950 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300">admin</span>
  if (!u.senha_definida) return <span className="shrink-0 rounded bg-amber-950 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">ainda não entrou</span>
  return null
}

// Ficha do usuário: o que ele tem, o que já recebeu e o que dá para fazer
function Ficha({ usuario: u, aoEscolher }) {
  const acoes = [
    ['dar', Coins],
    ['deposito', ArrowDownLeft],
    ['retirar', ArrowUpRight],
    ['saque', ArrowUpRight],
    u.clube_id ? ['liberar', ShieldOff] : ['atribuir', Shield],
    ...(u.admin ? [] : [['senha', KeyRound]]),
  ]
  const numeros = [
    ['Carteira', moeda(u.saldo)],
    ['Rake', qtdRake(u.rake_saldo)],
    ['Eurofic recebido de você', moeda(u.eurofic_entregue)],
    ['Rake recebido de você', qtdRake(u.rake_entregue)],
    ...(u.clube_id ? [['Caixa do clube', moeda(u.caixa)]] : []),
  ]
  return (
    <>
      <div className="flex items-center gap-3">
        <Bolinha nome={u.apelido} className="size-12 text-xl" />
        <div className="min-w-0">
          <p className="text-xs text-slate-400">
            {[u.nome_completo, u.usuario && `usuário: ${u.usuario}`].filter(Boolean).join(' · ') || 'Sem nome completo'}
          </p>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            {u.clube_id ? <><Escudo id={u.clube_id} className="size-5" />{u.clube_nome}</> : 'Sem clube'}
          </p>
          <p className="text-xs text-slate-500">Cadastro em {dataLocal(u.criado_em)}</p>
        </div>
      </div>
      <dl className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900 px-3 text-sm">
        {numeros.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex justify-between gap-3 py-2">
            <dt className="text-slate-400">{rotulo}</dt>
            <dd className="shrink-0 font-semibold whitespace-nowrap tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-2 gap-2">
        {acoes.map(([tipo, Icone]) => (
          <button
            key={tipo}
            type="button"
            onClick={() => aoEscolher(tipo)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-2 text-sm font-semibold ${tipo === 'dar' ? 'border-emerald-500 bg-emerald-500 text-slate-950' : tipo === 'liberar' ? 'border-slate-700 text-red-400' : 'border-slate-700 bg-slate-900 hover:border-emerald-400/50'}`}
          >
            <Icone aria-hidden="true" className="size-4 shrink-0" />
            {titulos[tipo]}
          </button>
        ))}
      </div>
    </>
  )
}

const filtros = { todos: ['Todos', () => true], com: ['Com clube', (u) => u.clube_id], sem: ['Sem clube', (u) => !u.clube_id] }
const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function Lista({ usuarios, livres, reserva, recarregar, atualizando, irPara }) {
  const [aberto, setAberto] = useState(null) // { tipo: 'ficha' ou uma ação, perfilId }
  const [filtro, setFiltro] = useState('todos')
  const [busca, setBusca] = useState('')
  const fechar = useCallback(() => setAberto(null), [])
  const usuario = usuarios.find((u) => u.perfil_id === aberto?.perfilId)
  const lista = usuarios.filter((u) => filtros[filtro][1](u) && semAcento(`${u.apelido} ${u.nome_completo} ${u.usuario} ${u.clube_nome}`).includes(semAcento(busca.trim())))

  // Depois da ação, volta para a ficha já com os números novos
  function concluir() {
    setAberto((a) => a && { ...a, tipo: 'ficha' })
    recarregar()
  }

  function conteudo() {
    const key = `${aberto.tipo}-${usuario.perfil_id}`
    const props = { usuario, aoConcluir: concluir }
    if (aberto.tipo === 'ficha') return <Ficha usuario={usuario} aoEscolher={(tipo) => setAberto({ tipo, perfilId: usuario.perfil_id })} />
    if (aberto.tipo === 'senha') return <NovaSenha key={key} usuario={usuario} />
    if (aberto.tipo === 'dar') return <DarEurofic key={key} {...props} reserva={reserva} />
    if (aberto.tipo === 'retirar') return <RetirarEurofic key={key} {...props} />
    if (aberto.tipo === 'deposito' || aberto.tipo === 'saque') return <MexerRake key={key} {...props} tipo={aberto.tipo} />
    return <Formulario key={key} {...props} tipo={aberto.tipo} livres={livres} />
  }

  return (
    <>
      <Card className="grid grid-cols-3 gap-2 p-3">
        <Stat rotulo="Usuários" valor={usuarios.length} destaque />
        <Stat rotulo="Com clube" valor={usuarios.filter((u) => u.clube_id).length} />
        <Stat rotulo="Sem clube" valor={usuarios.filter((u) => !u.clube_id).length} />
      </Card>

      <div className="mt-3 flex gap-2">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou clube" aria-label="Buscar usuário" className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 text-base outline-none focus:border-emerald-400" />
        <button type="button" onClick={() => irPara('convites')} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/50 px-3 text-sm font-semibold text-emerald-400">
          <UserPlus aria-hidden="true" className="size-4" />
          Convidar
        </button>
      </div>
      <Tabs className="mt-3 mb-2" opcoes={Object.entries(filtros).map(([chave, [rotulo]]) => [chave, rotulo])} ativa={filtro} aoMudar={setFiltro} />

      {lista.length === 0 ? (
        <EmptyState>Nenhum usuário encontrado</EmptyState>
      ) : (
        <ul className={`grid grid-cols-1 gap-2 lg:grid-cols-2 ${atualizando ? 'opacity-60' : ''}`}>
          {lista.map((u) => (
            <li key={u.perfil_id}>
              <button type="button" onClick={() => setAberto({ tipo: 'ficha', perfilId: u.perfil_id })} className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-left hover:border-emerald-400/50">
                <Bolinha nome={u.apelido} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 truncate font-medium">{u.apelido}</span>
                    <Selo usuario={u} />
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                    {u.clube_id ? <><Escudo id={u.clube_id} className="size-4" /><span className="truncate">{u.clube_nome}</span></> : 'Sem clube'}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-slate-400 tabular-nums">
                  <b className="block text-sm text-slate-200">{moeda(u.saldo)}</b>
                  {qtdRake(u.rake_saldo)} rake
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {usuario && (
        <FolhaInferior titulo={aberto.tipo === 'ficha' ? usuario.apelido : `${titulos[aberto.tipo]} · ${usuario.apelido}`} aoFechar={fechar} centro>
          {conteudo()}
        </FolhaInferior>
      )}
    </>
  )
}

export default function Usuarios({ irPara }) {
  return (
    <Secao consulta={buscarUsuarios}>
      {(dados, recarregar, atualizando) => <Lista {...dados} recarregar={recarregar} atualizando={atualizando} irPara={irPara} />}
    </Secao>
  )
}
