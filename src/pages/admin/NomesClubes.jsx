import { useRef, useState } from 'react'
import { useToast } from '../../contexts/toast.js'
import { exigir } from '../../lib/dados.js'
import { limparCache } from '../../lib/cache.js'
import { traduzirErro } from '../../lib/erros.js'
import { supabase } from '../../lib/supabase.js'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import Stat from '../../components/ui/Stat.jsx'
import { botaoPrincipal, Secao } from './comum.jsx'

// nomes_reais_ativo() -> boolean
const buscarEstado = async () => ({ data: exigir(await supabase.rpc('nomes_reais_ativo')) === true })

function Painel({ ativo }) {
  const avisar = useToast()
  const [estado, setEstado] = useState(ativo)
  const [ocupado, setOcupado] = useState(false)
  const [trocados, setTrocados] = useState(null)
  const emAndamento = useRef(false)

  async function alternar() {
    if (emAndamento.current) return
    emAndamento.current = true
    setOcupado(true)
    try {
      // admin_nomes_reais(p_ativo) -> { nomes_reais, clubes_trocados }
      const resposta = exigir(await supabase.rpc('admin_nomes_reais', { p_ativo: !estado }))
      const n = Number(resposta?.clubes_trocados ?? 0)
      setEstado(resposta?.nomes_reais === true)
      setTrocados(n)
      avisar(`Trocados: ${n} clubes`)
      limparCache()
      // Recarrega para limpar qualquer nome de clube guardado em memória
      setTimeout(() => window.location.reload(), 1200)
    } catch (e) {
      avisar(traduzirErro(e), 'erro')
      emAndamento.current = false
      setOcupado(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <Stat rotulo="Nomes reais" valor={estado ? 'ligado' : 'desligado'} destaque={estado} />
      <p className="mt-3 text-sm text-slate-300">
        Vale para todos os usuários. Cada um precisa atualizar a página. Uso só para orientação durante os testes.
      </p>
      {trocados !== null && (
        <p role="status" className="mt-2 text-sm font-medium text-emerald-400">
          Trocados: {trocados} clubes
        </p>
      )}
      <button type="button" disabled={ocupado} onClick={alternar} className={`${botaoPrincipal} mt-3`}>
        {ocupado ? 'Aguarde…' : estado ? 'Desligar nomes reais' : 'Ligar nomes reais'}
      </button>
    </div>
  )
}

export default function NomesClubes() {
  return (
    <>
      <SectionTitle className="mb-2">Nomes dos clubes</SectionTitle>
      <Secao consulta={buscarEstado}>{(ativo) => <Painel ativo={ativo} />}</Secao>
    </>
  )
}
