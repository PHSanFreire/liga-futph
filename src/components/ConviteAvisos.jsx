import { Bell, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { exigir, ligarAvisos, suportaAvisos } from '../lib/avisos.js'
import { traduzirErro } from '../lib/erros.js'
import { supabase } from '../lib/supabase.js'

const CHAVE = 'futph-convite-avisos'

// Início: oferece ligar os avisos uma vez por aparelho. Depois de aceitar ou fechar, some (fica no menu)
export default function ConviteAvisos() {
  const avisar = useToast()
  const [mostrar, setMostrar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    let visto = true
    try {
      visto = Boolean(localStorage.getItem(CHAVE))
    } catch {
      // sem armazenamento não dá para lembrar que já ofereceu: melhor não insistir
    }
    const t = setTimeout(() => setMostrar(!visto && suportaAvisos() && Notification.permission === 'default'), 0)
    return () => clearTimeout(t)
  }, [])
  if (!mostrar) return null

  function fechar() {
    try {
      localStorage.setItem(CHAVE, '1')
    } catch {
      // some só nesta visita
    }
    setMostrar(false)
  }
  async function ligar() {
    setOcupado(true)
    try {
      await ligarAvisos()
      fechar()
      await supabase.rpc('avisos_testar').then(exigir)
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
      if (Notification.permission !== 'default') fechar()
    } finally {
      setOcupado(false)
    }
  }
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900 py-1 pl-3 text-sm">
      <Bell aria-hidden="true" className="size-5 shrink-0 text-emerald-400" />
      <span className="min-w-0 flex-1">Receber resultados e propostas no celular?</span>
      <button type="button" disabled={ocupado} onClick={ligar} className="min-h-9 shrink-0 rounded-lg bg-emerald-500 px-3 text-xs font-bold text-slate-950 disabled:opacity-50">
        Ligar
      </button>
      <button type="button" aria-label="Agora não" onClick={fechar} className="flex size-11 shrink-0 items-center justify-center text-slate-500">
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}
