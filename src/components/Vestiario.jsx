import { Angry, Frown, Meh, Smile } from 'lucide-react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data } from '../lib/formato.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { HUMOR_BAIXO } from './CaraZangada.jsx'
import Dobra from './Dobra.jsx'
import PosBadge from './PosBadge.jsx'

// Já joga o que esperava (mesma folga do banco: 5 pontos)
const jogaOBastante = (j) => j.espera != null && Number(j.fez) >= Number(j.espera) - 5
const reclama = (j) => j.pediu || j.humor < HUMOR_BAIXO || (j.promessa_ate && !jogaOBastante(j))

// [ícone, cor, texto] da situação de cada um
function situacao(j) {
  if (j.pediu) return [Angry, 'text-red-400', 'Pediu para sair']
  if (!reclama(j)) return [Smile, 'text-success-400', 'Promessa em dia']
  return [Frown, 'text-amber-300', j.promessa_ate && !jogaOBastante(j) ? 'Esperando sua promessa' : 'Chateado']
}

function clima(valor) {
  if (valor <= -0.2) return [Frown, 'text-red-400', 'Clima ruim: o time rende menos.']
  if (valor < 0.05) return [Meh, 'text-amber-300', 'Clima normal.']
  return [Smile, 'text-success-400', 'Clima bom: o time rende um pouco mais.']
}

// Humor do elenco. dados: RPC humor_elenco, lida em MeuClube (nula com o motor desligado)
export default function Vestiario({ dados, recarregar, aoNegociar }) {
  const { ocupado, executar } = useAcao()
  if (!dados) return null
  if (!dados.lista?.length) {
    return <p id="vestiario" className="mt-3 scroll-mt-24 text-xs text-slate-400"><b className="font-semibold text-slate-300">Vestiário:</b> o humor aparece em até 7 dias da liga.</p>
  }

  const [Icone, cor, texto] = clima(Number(dados.clima))
  // Quem reclama primeiro; depois quem só espera o fim do prazo de uma promessa que está sendo cumprida
  const chateados = dados.lista.filter(reclama)
  const emDia = dados.lista.filter((j) => j.promessa_ate && !reclama(j))
  const resumo = chateados.length ? `${chateados.length} ${chateados.length === 1 ? 'chateado' : 'chateados'}` : `${emDia.length} ${emDia.length === 1 ? 'promessa' : 'promessas'} em dia`

  if (chateados.length + emDia.length === 0) {
    return (
      <p id="vestiario" className="mt-3 flex scroll-mt-24 items-center gap-1.5 text-xs text-slate-400">
        <Icone aria-hidden="true" className={`size-4 shrink-0 ${cor}`} />
        <span>
          <b className="font-semibold text-slate-300">Vestiário:</b> {texto}
        </span>
      </p>
    )
  }

  async function prometer(j) {
    if (!(await confirmar(`Prometer mais jogos a ${j.nome}? Ele se acalma, mas você tem 42 dias da liga para cumprir. Se não cumprir, ele fica pior do que está.`))) return
    executar('prometer_jogos', { p_jogador: j.id }, `${j.nome} vai esperar. Agora coloque ele para jogar.`, recarregar)
  }

  return (
    <Dobra titulo={`Vestiário (${resumo})`} ancora="vestiario">
        <p className="flex items-center gap-2 p-3 text-sm">
          <Icone aria-hidden="true" className={`size-5 shrink-0 ${cor}`} />
          <span>{texto}</span>
        </p>
        {/* Quem reclama e quem tem promessa correndo */}
          <ul className="divide-y divide-slate-800 border-t border-slate-800">
            {[...chateados, ...emDia].map((j) => {
              const [Cara, tom, rotulo] = situacao(j)
              return (
              <li key={j.id} className="space-y-2 p-3">
                <div className="flex items-start gap-2">
                  <Cara aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${tom}`} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex items-center gap-1.5 font-medium">
                      <BandeiraJogador id={j.id} />
                      <span className="truncate">{j.nome}</span>
                      <PosBadge pos={j.posicao} />
                      <b>{j.nota}</b>
                    </p>
                    <p className="text-xs text-slate-400">
                      <b className={tom}>{rotulo}</b>
                      {j.motivo && `: ${j.motivo}`}. Jogou {Number(j.fez)}% dos minutos e espera {Number(j.espera)}%.
                      {!j.motivo && reclama(j) && jogaOBastante(j) && ' Já joga o que esperava: o humor volta aos poucos.'}
                      {j.promessa_ate && (jogaOBastante(j) ? ` Continue assim até ${data(j.promessa_ate)}.` : ` Você prometeu mais jogos até ${data(j.promessa_ate)}.`)}
                    </p>
                  </div>
                </div>
                {(j.pode_prometer || !j.emprestado) && (
                  <div className="flex gap-2">
                    {j.pode_prometer && (
                      <button type="button" disabled={ocupado} onClick={() => prometer(j)} className="min-h-9 rounded-lg border border-emerald-400/60 px-2.5 text-xs font-semibold text-emerald-400 disabled:opacity-50">
                        Prometer mais jogos
                      </button>
                    )}
                    {!j.emprestado && (
                      <button type="button" disabled={ocupado} onClick={() => aoNegociar(j.id)} className="min-h-9 rounded-lg border border-slate-700 px-2.5 text-xs font-semibold disabled:opacity-50">
                        Vender ou emprestar
                      </button>
                    )}
                  </div>
                )}
              </li>
              )
            })}
          </ul>
    </Dobra>
  )
}
