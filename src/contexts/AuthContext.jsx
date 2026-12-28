import { useEffect, useState } from 'react'
import { limparCache } from '../lib/cache.js'
import { emailDoLogin, limparUsuario, mensagemDaFuncao, usuarioValido } from '../lib/convites.js'
import { supabase } from '../lib/supabase.js'
import { AuthContext } from './auth.js'

export function AuthProvider({ children }) {
  // undefined = ainda verificando; null = deslogado
  const [sessao, setSessao] = useState(undefined)

  useEffect(() => {
    let dono
    // Dispara INITIAL_SESSION logo ao assinar, então não precisa de getSession()
    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      // Trocou a conta: nada do que foi guardado vale para a outra
      if (dono !== novaSessao?.user?.id) limparCache()
      dono = novaSessao?.user?.id
      setSessao(novaSessao)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  async function entrar(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw error
  }

  // login: usuário, e-mail ou WhatsApp. Conta antiga tem outro e-mail por trás do usuário: a Edge Function resolve sem mostrar qual é
  async function entrarComLogin(login, senha) {
    try {
      await entrar(emailDoLogin(login), senha)
    } catch (e) {
      const usuario = limparUsuario(login)
      if (e.code !== 'invalid_credentials' || String(login).includes('@') || !usuarioValido(usuario)) throw e
      const { data, error } = await supabase.functions.invoke('entrar-usuario', { body: { usuario, senha } })
      if (error || !data?.access_token) throw new Error(await mensagemDaFuncao(error, data))
      const { error: falhou } = await supabase.auth.setSession(data)
      if (falhou) throw falhou
    }
  }

  // Retorna true se o Supabase exigir confirmação por e-mail antes do primeiro login
  async function cadastrar(email, senha, apelido) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { data: { apelido }, emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    return !data.session
  }

  async function sair() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
  }

  const valor = {
    usuario: sessao?.user ?? null,
    carregando: sessao === undefined,
    entrar,
    entrarComLogin,
    cadastrar,
    sair,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
