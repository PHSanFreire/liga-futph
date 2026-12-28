import { Bell } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../contexts/toast.js'
import { assinaturaAtual, desligarAvisos, exigir, ligarAvisos, suportaAvisos } from '../lib/avisos.js'
import { traduzirErro } from '../lib/erros.js'
import { ehIos, jaInstalado } from '../lib/instalar.js'
import { supabase } from '../lib/supabase.js'

const TIPOS = [
  ['jogos', 'Resultados'],
  ['propostas', 'Propostas'],
  ['duelos', 'Duelos'],
]

// No menu: liga os avisos neste aparelho e escolhe o que chega
export default function AvisosNoCelular() {
  const avisar = useToast()
  const [ligado, setLigado] = useState(null) // nulo enquanto confere
  const [tipos, setTipos] = useState({ jogos: true, propostas: true, duelos: true })
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let ativo = true
    assinaturaAtual()
      .then((a) => ativo && setLigado(Boolean(a)))
      .catch(() => ativo && setLigado(false))
    supabase.rpc('avisos_estado').then(({ data }) => ativo && data && setTipos({ jogos: data.jogos, propostas: data.propostas, duelos: data.duelos }))
    return () => {
      ativo = false
    }
  }, [])

  const fazer = useCallback(
    async (acao, sucesso) => {
      setOcupado(true)
      try {
        await acao()
        if (sucesso) avisar(sucesso)
        return true
      } catch (e) {
        avisar(traduzirErro(e), 'erro')
        return false
      } finally {
        setOcupado(false)
      }
    },
    [avisar],
  )

  if (!suportaAvisos()) {
    // No iPhone os avisos só existem com o app instalado na tela de início
    if (!ehIos() || jaInstalado()) return null
    return <p className="px-3 text-xs text-slate-400">Para receber avisos no iPhone, instale o app: Compartilhar, Adicionar à Tela de Início.</p>
  }

  async function alternar() {
    if (ligado) {
      if (await fazer(desligarAvisos, 'Avisos desligados neste aparelho.')) setLigado(false)
    } else if (await fazer(ligarAvisos)) {
      setLigado(true)
      await fazer(() => supabase.rpc('avisos_testar').then(exigir))
    }
  }

  async function mudar(tipo) {
    const antes = tipos
    const novos = { ...tipos, [tipo]: !tipos[tipo] }
    setTipos(novos)
    if (!(await fazer(() => supabase.rpc('avisos_preferir', { p_jogos: novos.jogos, p_propostas: novos.propostas, p_duelos: novos.duelos }).then(exigir)))) setTipos(antes)
  }

  return (
    <div className="px-3">
      <button type="button" role="switch" aria-checked={Boolean(ligado)} disabled={ocupado || ligado === null} onClick={alternar} className="flex min-h-12 w-full items-center gap-2.5 text-left text-base text-slate-200 disabled:opacity-60">
        <Bell aria-hidden="true" className="size-5 shrink-0" />
        <span className="flex-1">Avisos no celular</span>
        <span aria-hidden="true" className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${ligado ? 'justify-end bg-emerald-500' : 'bg-slate-700'}`}>
          <span className="size-5 rounded-full bg-white shadow" />
        </span>
      </button>
      {ligado && (
        <div className="flex flex-wrap items-center gap-1.5 pb-2">
          {TIPOS.map(([chave, rotulo]) => (
            <button
              key={chave}
              type="button"
              aria-pressed={tipos[chave]}
              disabled={ocupado}
              onClick={() => mudar(chave)}
              className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${tipos[chave] ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-400' : 'border-slate-700 text-slate-500 line-through'}`}
            >
              {rotulo}
            </button>
          ))}
          <button type="button" disabled={ocupado} onClick={() => fazer(() => supabase.rpc('avisos_testar').then(exigir), 'Aviso de teste enviado.')} className="ml-auto min-h-9 px-1 text-xs font-semibold text-slate-400 underline">
            Testar
          </button>
        </div>
      )}
    </div>
  )
}
