import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Carregando } from '../components/Estado.jsx'
import { useAuth } from '../contexts/auth.js'
import { limparCache } from '../lib/cache.js'
import { moeda, qtdRake } from '../lib/formato.js'
import { limparUsuario, sugerirUsuario, usuarioValido } from '../lib/convites.js'
import { supabase } from '../lib/supabase.js'

const campo =
  'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 pr-20 text-base outline-none focus:border-emerald-400'

// Lê a mensagem {erro} que a Edge Function devolve em respostas não-2xx
async function mensagemDaFuncao(error, data) {
  if (data?.erro) return data.erro
  try {
    const corpo = await error?.context?.json?.()
    if (corpo?.erro) return corpo.erro
  } catch {
    // corpo ilegível: cai na mensagem genérica
  }
  if (/failed to fetch|networkerror|load failed/i.test(error?.message ?? '')) return 'Sem conexão com o servidor.'
  return 'Não foi possível criar sua conta. Tente de novo ou peça um novo convite.'
}

function Moldura({ children }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="flex items-center justify-center gap-3 text-3xl font-bold">
        <img src="/icons/icon-192.png" alt="" width="32" height="32" className="size-8 shrink-0 rounded-lg" />
        <span>
          Liga <span className="text-emerald-400">FutPH</span>
        </span>
      </h1>
      {children}
    </div>
  )
}

function CampoSenha({ rotulo, valor, aoMudar, mostrar, aoAlternar }) {
  return (
    <label className="block text-sm text-slate-300">
      {rotulo}
      <div className="relative mt-1">
        <input
          className={campo}
          type={mostrar ? 'text' : 'password'}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
        <button type="button" onClick={aoAlternar} className="absolute inset-y-0 right-0 px-3 text-xs text-slate-400">
          {mostrar ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </label>
  )
}

export default function Convite() {
  const { token } = useParams()
  const { entrar, entrarComLogin } = useAuth()
  const navegar = useNavigate()
  const [info, setInfo] = useState(undefined) // undefined = carregando; null = inválido
  const [apelido, setApelido] = useState('') // só no convite de amigo: ele escolhe o nome na liga
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    supabase.rpc('convite_info', { p_token: token }).then(({ data, error }) => {
      if (!ativo) return
      setInfo(error ? null : (data ?? null))
      if (data?.de_amigo) setApelido(data.apelido)
      if (data) setUsuario(sugerirUsuario(data.nome, data.apelido))
    })
    return () => {
      ativo = false
    }
  }, [token])

  if (info === undefined) return <Carregando />
  const soSenha = info?.tipo === 'senha' // link de quem esqueceu a senha

  if (info === null) {
    return (
      <Moldura>
        <p className="mt-8 text-center text-slate-300">Link inválido, vencido ou já usado.</p>
        <Link to="/login" className="mt-4 text-center text-sm text-emerald-400 underline">
          Ir para o login
        </Link>
      </Moldura>
    )
  }

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')
    if (info.de_amigo && apelido.trim().length < 2) return setErro('Escreva o nome que você vai usar na liga.')
    if (!soSenha && !usuarioValido(usuario)) return setErro('O usuário precisa ter de 8 a 20 letras ou números, com pelo menos uma letra.')
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== confirmar) return setErro('As senhas não conferem.')
    setEnviando(true)
    try {
      const { data, error } = await supabase.functions.invoke('aceitar-convite', { body: soSenha ? { token, senha } : { token, usuario, senha, ...(info.de_amigo && { apelido: apelido.trim() }) } })
      if (error || data?.erro || !(data?.email || data?.usuario)) throw new Error(await mensagemDaFuncao(error, data))
      limparCache()
      if (soSenha) await entrarComLogin(data.usuario, senha)
      else await entrar(data.email, senha)
      navegar('/', { replace: true })
    } catch (e2) {
      setErro(e2.message)
      setEnviando(false)
    }
  }

  return (
    <Moldura>
      <p className="mt-6 text-center text-lg font-semibold">Olá, {info.nome}!</p>
      {info.de_amigo && (
        <p className="mt-1 text-center text-sm text-slate-300">
          {info.convidou} convidou você. Sua conta começa com <b>{moeda(info.presente)}</b> e <b>{qtdRake(info.presente_rake)} rake</b>, dinheiro de brincadeira para montar seu time.
        </p>
      )}
      {!info.de_amigo && <p className="mt-1 text-center text-sm text-slate-400">
        {soSenha ? 'Seu usuário' : 'Seu apelido na liga'}: <span className="font-semibold text-emerald-400">{soSenha ? info.usuario : info.apelido}</span>
      </p>}
      <p className="mt-1 text-center text-sm text-slate-400">{soSenha ? 'Crie uma nova senha para entrar.' : 'Escolha um usuário e uma senha. É com eles que você entra depois.'}</p>

      <form onSubmit={aoEnviar} className="mt-6 space-y-4">
        {info.de_amigo && <label className="block text-sm text-slate-300">
          Seu nome na liga
          <input className={`${campo} mt-1`} value={apelido} onChange={(e) => setApelido(e.target.value)} required maxLength={30} autoComplete="nickname" />
        </label>}
        {!soSenha && <label className="block text-sm text-slate-300">
          Usuário (mínimo 8 letras ou números)
          <input className={`${campo} mt-1`} value={usuario} onChange={(e) => setUsuario(limparUsuario(e.target.value))} required maxLength={20} placeholder="phfreire" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" />
        </label>}
        <CampoSenha rotulo="Senha (mínimo 8 caracteres)" valor={senha} aoMudar={setSenha} mostrar={mostrar} aoAlternar={() => setMostrar((m) => !m)} />
        <CampoSenha rotulo="Confirmar senha" valor={confirmar} aoMudar={setConfirmar} mostrar={mostrar} aoAlternar={() => setMostrar((m) => !m)} />
        {erro && <p role="alert" className="text-sm break-words text-red-400">{erro}</p>}
        <button type="submit" disabled={enviando} className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:opacity-50">
          {enviando ? 'Aguarde…' : soSenha ? 'Salvar e entrar' : 'Criar conta e entrar'}
        </button>
      </form>
    </Moldura>
  )
}
