import { useToast } from '../contexts/toast.js'
import { linkDoConvite, linkEmail, linkWhatsapp } from '../lib/convites.js'

const envio = 'flex min-h-11 items-center justify-center rounded-lg border border-emerald-500 px-3 text-sm font-semibold text-emerald-400'

// Link de convite ou de nova senha com as formas de mandar: copiar, WhatsApp, e-mail e o menu do celular
export default function EnviarLink({ titulo, token, whatsapp, mensagem, assunto }) {
  const avisar = useToast()

  async function copiar() {
    try {
      await navigator.clipboard.writeText(linkDoConvite(token))
      avisar('Link copiado!')
    } catch {
      avisar('Não foi possível copiar. Segure o dedo no link para copiar.', 'erro')
    }
  }

  // Fechar o menu de compartilhar sem escolher não é erro
  async function compartilhar() {
    try {
      await navigator.share({ title: 'Liga FutPH', text: mensagem })
    } catch (e) {
      if (e.name !== 'AbortError') avisar('Não foi possível compartilhar. Copie o link.', 'erro')
    }
  }

  return (
    <div className="mt-2 rounded-lg border border-emerald-400/40 p-2.5">
      <p className="text-sm font-semibold">{titulo}</p>
      <p className="mt-1 text-xs break-all text-slate-400 select-all">{linkDoConvite(token)}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={copiar} className={envio}>Copiar link</button>
        <a href={linkWhatsapp(whatsapp, mensagem)} target="_blank" rel="noopener noreferrer" className={envio}>WhatsApp</a>
        <a href={linkEmail(assunto, mensagem)} className={envio}>E-mail</a>
        {typeof navigator.share === 'function' && <button type="button" onClick={compartilhar} className={envio}>Compartilhar</button>}
      </div>
    </div>
  )
}
