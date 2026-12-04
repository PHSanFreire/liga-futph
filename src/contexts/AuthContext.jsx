import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { AuthContext } from './auth.js'

export function AuthProvider({ children }) {
  // undefined = ainda verificando; null = deslogado
  const [sessao, setSessao] = useState(undefined)

  useEffect(() => {
    // Dispara INITIAL_SESSION logo ao assinar, então não precisa de getSession()
    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  async function entrar(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw error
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
    cadastrar,
    sair,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
