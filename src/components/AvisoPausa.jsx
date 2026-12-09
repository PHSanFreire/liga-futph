import { Flag, TreePalm } from 'lucide-react'

// "23/03" a partir de "2027-03-23" (sem passar por fuso)
const diaMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

// Faixa de período sem jogos: "Data FIFA (março) · 23/03 a 01/04 · sem jogos"
// pausa: { inicio, fim, nome, tipo: 'fifa' | 'ferias' }
export default function AvisoPausa({ pausa }) {
  const Icone = pausa.tipo === 'fifa' ? Flag : TreePalm
  return (
    <li className="flex items-center gap-2 rounded-xl border border-dashed border-amber-800 bg-amber-950/30 px-3 py-2 text-xs font-medium text-amber-300 list-none">
      <Icone aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0">
        {pausa.nome} · {diaMes(pausa.inicio)} a {diaMes(pausa.fim)} · sem jogos
      </span>
    </li>
  )
}
