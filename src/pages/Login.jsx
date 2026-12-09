import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Carregando } from '../components/Estado.jsx'
import { useAuth } from '../contexts/auth.js'
import { emailDoWhatsapp, mascararWhatsapp, whatsappValido } from '../lib/convites.js'

const mensagens = {
  invalid_credentials: 'Login ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
  user_already_exists: 'Já existe uma conta com este e-mail.',
  weak_password: 'Senha fraca. Use uma senha mais longa.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos.',
  signup_disabled: 'O cadastro está desativado.',
}

const campo =
  'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400'

export default function Login() {
  const { usuario, carregando, entrar, cadastrar } = useAuth()
  const local = useLocation()
  const [modo, setModo] = useState('entrar')
  const [apelido, setApelido] = useState('')
  const [email, setEmail] = useState('')
  const [via, setVia] = useState('email') // email | whatsapp (só no modo entrar)
  const [whatsapp, setWhatsapp] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const cadastro = modo === 'cadastrar'
  const porWhatsapp = !cadastro && via === 'whatsapp'

  if (carregando) return <Carregando />
  if (usuario) return <Navigate to={local.state?.de ?? '/'} replace />

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')
    setAviso('')
    if (cadastro && !apelido.trim()) {
      setErro('Informe um apelido.')
      return
    }
    if (porWhatsapp && !whatsappValido(whatsapp)) {
      setErro('Informe o WhatsApp com DDD.')
      return
    }
    setEnviando(true)
    try {
      if (cadastro) {
        const precisaConfirmar = await cadastrar(email.trim(), senha, apelido.trim())
        if (precisaConfirmar) {
          setAviso('Cadastro feito! Confira seu e-mail para confirmar a conta.')
          setModo('entrar')
        }
      } else {
        await entrar(porWhatsapp ? emailDoWhatsapp(whatsapp) : email.trim(), senha)
      }
    } catch (e) {
      setErro(mensagens[e.code] ?? e.message)
    } finally {
      setEnviando(false)
    }
  }

  function trocarModo() {
    setModo(cadastro ? 'entrar' : 'cadastrar')
    setErro('')
    setAviso('')
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="flex items-center justify-center gap-3 text-3xl font-bold">
        <img src="/icons/icon-192.png" alt="" width="32" height="32" className="size-8 shrink-0 rounded-lg" />
        <span>
          Liga <span className="text-emerald-400">FutPH</span>
        </span>
      </h1>
      <p className="mt-2 text-center text-sm text-slate-400">{cadastro ? 'Crie sua conta' : 'Entre na sua conta'}</p>

      {!cadastro && (
        <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1 text-sm font-medium">
          {[['email', 'E-mail'], ['whatsapp', 'WhatsApp']].map(([chave, rotulo]) => (
            <button
              key={chave}
              type="button"
              onClick={() => {
                setVia(chave)
                setErro('')
              }}
              className={`rounded-md py-2 ${via === chave ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={aoEnviar} className="mt-6 space-y-4">
        {cadastro && (
          <label className="block text-sm text-slate-300">
            Apelido
            <input className={campo} value={apelido} onChange={(e) => setApelido(e.target.value)} required maxLength={30} autoComplete="nickname" />
          </label>
        )}
        {porWhatsapp ? (
          <label className="block text-sm text-slate-300">
            WhatsApp
            <input
              className={campo}
              type="tel"
              inputMode="tel"
              placeholder="(74) 99999-9999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(mascararWhatsapp(e.target.value))}
              required
              autoComplete="username"
            />
          </label>
        ) : (
          <label className="block text-sm text-slate-300">
            E-mail
            <input className={campo} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
        )}
        <label className="block text-sm text-slate-300">
          Senha
          <input
            className={campo}
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            minLength={cadastro ? 6 : undefined}
            autoComplete={cadastro ? 'new-password' : 'current-password'}
          />
        </label>

        {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
        {aviso && <p role="status" className="text-sm text-emerald-400">{aviso}</p>}

        <button type="submit" disabled={enviando} className="w-full rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950 disabled:opacity-50">
          {enviando ? 'Aguarde…' : cadastro ? 'Cadastrar' : 'Entrar'}
        </button>
      </form>

      {!cadastro && <p className="mt-4 text-xs text-slate-500">Esqueceu a senha? Peça um novo convite ao admin.</p>}

      <button type="button" onClick={trocarModo} className="mt-4 self-start text-sm text-slate-400 underline">
        {cadastro ? 'Já tenho conta' : 'Criar uma conta'}
      </button>
    </div>
  )
}
