// Utilitários do sistema de convites (WhatsApp)

export const DOMINIO_JOGADOR = 'jogador.futph.app'

// Só dígitos; com 10 ou 11 dígitos (DDD + número) adiciona o 55 na frente
export function normalizarWhatsapp(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '')
  return digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos
}

// "PH Freire" → "phfreire": minúsculas, sem espaço nem acento
export const limparUsuario = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 20)

export const usuarioValido = (u) => /^[a-z0-9._]{8,20}$/.test(u) && /[a-z]/.test(u)

// Sugestão para a tela do convite: o apelido ou, se for curto, o nome completo
export function sugerirUsuario(nome, apelido) {
  return [apelido, nome].map(limparUsuario).find(usuarioValido) ?? ''
}

// Um campo só no login: e-mail, WhatsApp (contas antigas) ou usuário
export function emailDoLogin(texto) {
  const t = String(texto ?? '').trim()
  if (t.includes('@')) return t
  if (!/[a-z]/i.test(t) && whatsappValido(normalizarWhatsapp(t).replace(/^55/, ''))) return `${normalizarWhatsapp(t)}@${DOMINIO_JOGADOR}`
  return `${limparUsuario(t)}@${DOMINIO_JOGADOR}`
}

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

export const mensagemDoConvite = (apelido, token) =>
  `Fala, ${apelido}! Você foi convidado para a Liga FutPH. Entre por este link para criar seu usuário e sua senha: ${linkDoConvite(token)}`

export const mensagemDeAmigo = (nome, token) =>
  `Fala, ${nome}! Estou jogando a Liga FutPH e quero você lá. Crie sua conta por este link, escolha um clube e comece com 1 bilhão de Eurofic (dinheiro do jogo): ${linkDoConvite(token)}`

export const mensagemDeSenha = (apelido, usuario, token) =>
  `Fala, ${apelido}! Crie uma nova senha da Liga FutPH por este link (vale 24 horas): ${linkDoConvite(token)}\n\nSeu usuário é ${usuario}.`

// Sem número, o WhatsApp abre e pergunta para quem mandar
export const linkWhatsapp = (whatsapp, mensagem) => `https://wa.me/${String(whatsapp ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`

// Abre o programa de e-mail com o texto pronto; o destinatário fica para preencher
export const linkEmail = (assunto, mensagem) => `mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`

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
