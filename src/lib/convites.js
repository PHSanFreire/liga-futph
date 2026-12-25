// Utilitários do sistema de convites (WhatsApp)

export const DOMINIO_JOGADOR = 'jogador.futph.app'

// Só dígitos; com 10 ou 11 dígitos (DDD + número) adiciona o 55 na frente
export function normalizarWhatsapp(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '')
  return digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos
}

export const emailDoWhatsapp = (texto) => `${normalizarWhatsapp(texto)}@${DOMINIO_JOGADOR}`

// Máscara brasileira enquanto digita: (74) 99999-9999. Aceita o 55 colado e ignora.
export function mascararWhatsapp(texto) {
  let d = String(texto ?? '').replace(/\D/g, '')
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  const corte = d.length === 11 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}-${d.slice(corte)}`
}

export const whatsappValido = (texto) => {
  const d = String(texto ?? '').replace(/\D/g, '')
  return d.length === 10 || d.length === 11
}

// Exibe 5574999999999 como (74) 99999-9999
export function formatarWhatsapp(numero) {
  const d = String(numero ?? '').replace(/\D/g, '')
  return mascararWhatsapp(d.startsWith('55') && d.length > 11 ? d.slice(2) : d)
}

export const linkDoConvite = (token) => `${window.location.origin}/convite/${token}`

// O número é o login do convidado, então vai junto na mensagem
export const mensagemDoConvite = (whatsapp, apelido, token) =>
  `Fala, ${apelido}! Você foi convidado para a Liga FutPH. Entre por este link e crie sua senha: ${linkDoConvite(token)}\n\nDepois, para entrar de novo, escolha WhatsApp e use o número ${formatarWhatsapp(whatsapp)}.`

export const linkWhatsapp = (whatsapp, apelido, token) =>
  `https://wa.me/${String(whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(mensagemDoConvite(whatsapp, apelido, token))}`

// Abre o programa de e-mail com o texto pronto; o destinatário fica para preencher
export const linkEmail = (whatsapp, apelido, token) =>
  `mailto:?subject=${encodeURIComponent('Convite para a Liga FutPH')}&body=${encodeURIComponent(mensagemDoConvite(whatsapp, apelido, token))}`

// Lê a mensagem {erro} que uma Edge Function devolve (inclusive em respostas não-2xx)
export async function mensagemDaFuncao(error, data) {
  if (data?.erro) return data.erro
  try {
    const corpo = await error?.context?.json?.()
    if (corpo?.erro) return corpo.erro
  } catch {
    // corpo ilegível: cai na mensagem genérica
  }
  if (/failed to fetch|networkerror|load failed/i.test(error?.message ?? '')) return 'Sem conexão com o servidor.'
  return error?.message ?? 'Não foi possível concluir. Tente de novo.'
}
