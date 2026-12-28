import { Angry, Frown, Meh, Smile } from 'lucide-react'
import { useCallback } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { exigir } from '../lib/dados.js'
import { data } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { BandeiraJogador } from './Bandeira.jsx'
import PosBadge from './PosBadge.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const LIMITE = 45 // abaixo disso o jogador aparece na lista

function clima(valor) {
  if (valor <= -0.2) return [Frown, 'text-red-400', 'Clima ruim: o time rende menos.']
  if (valor < 0.05) return [Meh, 'text-amber-300', 'Clima normal.']
  return [Smile, 'text-success-400', 'Clima bom: o time rende um pouco mais.']
}

// Humor do elenco (RPC humor_elenco; nula com o motor desligado)
export default function Vestiario({ aoNegociar }) {
  const { ocupado, executar } = useAcao()
  const buscar = useCallback(async () => ({ data: exigir(await supabase.rpc('humor_elenco')) }), [])
  const { dados, recarregar } = useConsulta(buscar, { manter: true })
  if (!dados) return null
  if (!dados.lista?.length) {
    return (
      <section>
        <SectionTitle>Vestiário</SectionTitle>
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-400">O humor do elenco aparece depois da primeira revisão, que é feita a cada 7 dias da liga.</p>
      </section>
    )
  }

  const [Icone, cor, texto] = clima(Number(dados.clima))
  const chateados = dados.lista.filter((j) => j.pediu || j.humor < LIMITE || j.promessa_ate)

  if (chateados.length === 0) {
    return (
      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
        <Icone aria-hidden="true" className={`size-4 shrink-0 ${cor}`} />
        <span>
          <b className="font-semibold text-slate-300">Vestiário:</b> {texto} Ninguém está reclamando agora.
        </span>
      </p>
    )
  }

  async function prometer(j) {
    if (!(await confirmar(`Prometer mais jogos a ${j.nome}? Ele se acalma, mas você tem 42 dias da liga para cumprir. Se não cumprir, ele fica pior do que está.`))) return
    executar('prometer_jogos', { p_jogador: j.id }, `${j.nome} vai esperar. Agora coloque ele para jogar.`, recarregar)
  }

  return (
    <section>
      <SectionTitle>Vestiário</SectionTitle>
      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <p className="flex items-center gap-2 p-3 text-sm">
          <Icone aria-hidden="true" className={`size-5 shrink-0 ${cor}`} />
          <span>{texto}</span>
        </p>
        {/* Quem reclama */}
          <ul className="divide-y divide-slate-800 border-t border-slate-800">
            {chateados.map((j) => (
              <li key={j.id} className="space-y-2 p-3">
                <div className="flex items-start gap-2">
                  {j.pediu ? <Angry aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-400" /> : <Frown aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-300" />}
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex items-center gap-1.5 font-medium">
                      <BandeiraJogador id={j.id} />
                      <span className="truncate">{j.nome}</span>
                      <PosBadge pos={j.posicao} />
                      <b>{j.nota}</b>
                    </p>
                    <p className="text-xs text-slate-400">
                      <b className={j.pediu ? 'text-red-400' : 'text-amber-300'}>{j.pediu ? 'Pediu para sair' : j.promessa_ate ? 'Esperando sua promessa' : 'Chateado'}</b>
                      {j.motivo && `: ${j.motivo}`}. Jogou {Number(j.fez)}% dos minutos e espera {Number(j.espera)}%.
                      {j.promessa_ate && ` Você prometeu mais jogos até ${data(j.promessa_ate)}.`}
                    </p>
                  </div>
                </div>
                {(j.pode_prometer || !j.emprestado) && (
                  <div className="flex gap-2">
                    {j.pode_prometer && (
                      <button type="button" disabled={ocupado} onClick={() => prometer(j)} className="min-h-10 flex-1 rounded-lg border border-emerald-400/60 text-xs font-semibold text-emerald-400 disabled:opacity-50">
                        Prometer mais jogos
                      </button>
                    )}
                    {!j.emprestado && (
                      <button type="button" disabled={ocupado} onClick={() => aoNegociar(j.id)} className="min-h-10 flex-1 rounded-lg border border-slate-700 text-xs font-semibold disabled:opacity-50">
                        Vender ou emprestar
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
      </div>
    </section>
  )
}
