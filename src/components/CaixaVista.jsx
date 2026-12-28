import { VISTAS } from '../lib/vistas.js'

// Caixinha perto da Copa: as setas passam as vistas e tocar no nome abre a lista
export default function CaixaVista({ vista, aoMudar }) {
  const atual = VISTAS.findIndex(([chave]) => chave === vista)
  const vizinha = (passo) => VISTAS[(atual + passo + VISTAS.length) % VISTAS.length]
  const seta = (passo, desenho) => (
    <button type="button" onClick={() => aoMudar(vizinha(passo)[0])} aria-label={`Ver ${vizinha(passo)[1]}`} className="flex h-9 w-7 items-center justify-center text-emerald-400 hover:brightness-125">
      <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3"><path d={desenho} fill="currentColor" /></svg>
    </button>
  )
  return (
    <div className="flex items-center rounded-full border border-slate-700 bg-slate-900 shadow">
      {seta(-1, 'M9 1v10L2 6Z')}
      <span className="font-display relative w-[4.6rem] text-center text-sm font-bold">
        {VISTAS[atual][1]}
        <select value={vista} onChange={(e) => aoMudar(e.target.value)} aria-label="O que ver" className="absolute -inset-y-2 inset-x-0 w-full cursor-pointer text-base opacity-0">
          {VISTAS.map(([chave, rotulo]) => <option key={chave} value={chave}>{rotulo}</option>)}
        </select>
      </span>
      {seta(1, 'M3 1v10l7-5Z')}
    </div>
  )
}
