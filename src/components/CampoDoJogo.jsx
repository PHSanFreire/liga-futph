import { Link } from 'react-router-dom'
import { posicionarTitulares } from '../lib/formacoes.js'
import { nomeCurto } from '../lib/nomes.js'
import { corPosicao } from '../lib/posicao.js'
import { textoDaNota } from '../lib/premios.js'
import { LinhasDoCampo } from './Gramado.jsx'

const sombra = '[text-shadow:0_1px_2px_rgba(0,0,0,0.95)]'
const repetir = (simbolo, n) => simbolo.repeat(Math.min(n, 5))

// Feitos do jogador naquele jogo, em símbolos
function Feitos({ a, ocorrencias }) {
  const dele = ocorrencias.filter((o) => o.jogador_id === a.jogador_id).map((o) => o.tipo)
  const texto = [repetir('⚽', a.gols), repetir('🅰', a.assistencias), dele.includes('amarelo') && '🟨', dele.includes('vermelho') && '🟥', dele.includes('lesao') && '✚'].filter(Boolean)
  return texto.length > 0 ? <span className="text-[10px] leading-none">{texto}</span> : null
}

// Os 11 que começaram um jogo, com a nota de cada um no círculo; embaixo, quem entrou no lugar e em que minuto.
// atuacoes: linhas de jogo_detalhe de um clube só. melhor: id do melhor em campo, com anel dourado
export default function CampoDoJogo({ atuacoes, ocorrencias, melhor }) {
  const titulares = atuacoes.filter((a) => a.entrou === 0).map((a, i) => ({ ...a, slot: i + 1, posicao_slot: a.posicao }))
  const noLugar = new Map(atuacoes.filter((a) => a.entrou > 0).map((a) => [a.substituiu, a]))
  return (
    <div className="gramado relative mx-auto aspect-[100/135] w-full max-w-md overflow-hidden rounded-xl border border-emerald-900/60" style={{ background: 'repeating-linear-gradient(to bottom, #0b3d26 0 12.5%, #0d4a2d 12.5% 25%)' }}>
      <LinhasDoCampo />
      {posicionarTitulares(null, titulares).map((a) => {
        const cor = corPosicao(a.posicao)
        const entrou = noLugar.get(a.jogador_id)
        return (
          <div key={a.jogador_id} className="absolute flex w-[22%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center" style={{ left: `${a.x}%`, top: `${a.y}%` }}>
            <Link to={`/jogadores?jogador=${a.jogador_id}`} aria-label={`${a.nome}, nota ${textoDaNota(a.nota)}${a.gols ? `, ${a.gols} gol(s)` : ''}`} className="flex w-full flex-col items-center">
              <span
                className={`font-display flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums shadow-md ${a.jogador_id === melhor ? 'ring-3 ring-amber-400' : ''}`}
                style={{ backgroundColor: cor.fundo, borderColor: cor.borda, color: cor.texto }}
              >
                {textoDaNota(a.nota)}
              </span>
              <span className={`w-full truncate text-[11px] leading-[13px] font-semibold text-white ${sombra}`}>{nomeCurto(a.nome)}</span>
              <Feitos a={a} ocorrencias={ocorrencias} />
            </Link>
            {entrou && (
              <Link to={`/jogadores?jogador=${entrou.jogador_id}`} aria-label={`Aos ${entrou.entrou} minutos entrou ${entrou.nome}, nota ${textoDaNota(entrou.nota)}`} className="flex max-w-full flex-col items-center rounded bg-black/60 px-1 py-0.5">
                <span className="max-w-full truncate text-[10px] leading-none font-semibold text-emerald-300">
                  ↑{entrou.entrou}&#39; {nomeCurto(entrou.nome)}
                </span>
                <Feitos a={entrou} ocorrencias={ocorrencias} />
              </Link>
            )}
          </div>
        )
      })}
    </div>
  )
}
