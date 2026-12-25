import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { qtdRake } from '../lib/formato.js'
import { EVENTO_CARTEIRA } from '../lib/rake.js'
import { supabase } from '../lib/supabase.js'

// Saldo de rake do usuário, no cabeçalho. Toque abre a Carteira, onde o rake vira Eurofic.
// Relê ao trocar de tela, ao voltar para o app e depois de uma conversão. Se falhar, só não aparece.
export default function SaldoRake({ usuarioId }) {
  const { pathname } = useLocation()
  const [saldo, setSaldo] = useState(null)

  useEffect(() => {
    if (!usuarioId) return undefined
    let ativo = true
    const ler = async () => {
      const { data, error } = await supabase.from('carteiras').select('rake_saldo').eq('perfil_id', usuarioId).maybeSingle()
      if (ativo && !error) setSaldo(Number(data?.rake_saldo ?? 0))
    }
    ler()
    window.addEventListener('focus', ler)
    window.addEventListener(EVENTO_CARTEIRA, ler)
    return () => {
      ativo = false
      window.removeEventListener('focus', ler)
      window.removeEventListener(EVENTO_CARTEIRA, ler)
    }
  }, [usuarioId, pathname])

  if (saldo === null) return null
  return (
    <Link to="/carteira" aria-label={`Saldo de rake: ${qtdRake(saldo)}. Abrir carteira`} className="block truncate text-xs font-semibold text-success-400 tabular-nums">
      {qtdRake(saldo)} rake
    </Link>
  )
}
