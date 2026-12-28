import { supabase } from './supabase.js'

// Avisos no celular (Web Push). O banco põe na fila, a Edge Function enviar-avisos manda e o public/sw.js mostra.
// Vale por aparelho: cada um precisa ligar no próprio celular

export const suportaAvisos = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export const exigir = ({ data, error }) => {
  if (error) throw error
  return data
}

const chaveEmBytes = (texto) => {
  const base = atob(texto.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (texto.length % 4)) % 4))
  return Uint8Array.from(base, (c) => c.charCodeAt(0))
}

// O navegador pode nunca registrar o service worker (no dev, por exemplo): não espera para sempre
const registro = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, falhar) => setTimeout(() => falhar(new Error('O app ainda está carregando. Tente de novo.')), 6000))])

// Devolve verdadeiro se o Google ou a Apple já recusou este endereço
const guardar = (assinatura) => {
  const { endpoint, keys } = assinatura.toJSON()
  return supabase.rpc('avisos_ligar', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth }).then(exigir)
}

const assinar = (reg, chave) => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(chave) })

// Grava o endereço do aparelho; se ele morreu, cria outro no lugar
async function gravarOuRenovar(reg, assinatura, chave) {
  if (!(await guardar(assinatura))) return
  const usada = chave ?? (await supabase.rpc('avisos_estado').then(exigir)).chave
  await assinatura.unsubscribe()
  await guardar(await assinar(reg, usada))
}

export async function assinaturaAtual() {
  if (!suportaAvisos() || Notification.permission !== 'granted') return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

export async function ligarAvisos() {
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') throw new Error(permissao === 'denied' ? 'O celular bloqueou os avisos do FutPH. Libere nas configurações do app ou do navegador.' : 'Você precisa permitir os avisos.')
  const [{ chave }, reg] = await Promise.all([supabase.rpc('avisos_estado').then(exigir), registro()])
  if (!chave) throw new Error('Os avisos ainda não estão prontos no servidor.')
  await gravarOuRenovar(reg, (await reg.pushManager.getSubscription()) ?? (await assinar(reg, chave)), chave)
}

export async function desligarAvisos() {
  const assinatura = await assinaturaAtual()
  if (!assinatura) return
  await supabase.rpc('avisos_desligar', { p_endpoint: assinatura.endpoint }).then(exigir)
  await assinatura.unsubscribe()
}

// Quem abriu o app já viu: tira o número do ícone e os avisos da barra
export async function limparNumero() {
  navigator.clearAppBadge?.().catch(() => {})
  const reg = await navigator.serviceWorker?.getRegistration()
  for (const aviso of (await reg?.getNotifications?.()) ?? []) aviso.close()
}

// Ao abrir o app: o aparelho passa a ser de quem está logado, e o endereço renovado pelo navegador é regravado
export async function conferirAvisos() {
  const assinatura = await assinaturaAtual()
  if (assinatura) await gravarOuRenovar(await registro(), assinatura)
}
