import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const BOTAO = 60 // largura de cada opção, em px
const MEIA_ALTURA = 27

// Espalha n opções num arco em volta do jogador, sem sair do campo.
// Testa arcos do menor raio para o maior e prefere abrir para o meio do campo.
function posicoes(x, y, w, h, n) {
  const paraOMeio = Math.atan2(h / 2 - y, w / 2 - x)
  let melhor = null
  for (let raio = 74; raio <= 150 && !melhor; raio += 6) {
    const passoMinimo = 2 * Math.asin(Math.min((BOTAO + 6) / (2 * raio), 1))
    for (const passo of [Math.max((2 * Math.PI) / n, passoMinimo), passoMinimo * 1.12, passoMinimo]) {
      if (passo * n > 2 * Math.PI + 0.001) continue
      for (let g = 0; g < 36; g += 1) {
        const centro = paraOMeio + (g * Math.PI) / 18
        const pontos = Array.from({ length: n }, (_, i) => {
          const a = centro + (i - (n - 1) / 2) * passo
          return { x: x + raio * Math.cos(a), y: y + raio * Math.sin(a) }
        })
        const cabe = pontos.every((p) => p.x >= BOTAO / 2 + 2 && p.x <= w - BOTAO / 2 - 2 && p.y >= MEIA_ALTURA + 2 && p.y <= h - MEIA_ALTURA - 2)
        const desvio = Math.min(g, 36 - g)
        if (cabe && (!melhor || desvio < melhor.desvio)) melhor = { pontos, desvio }
      }
      if (melhor) break
    }
  }
  if (melhor) return melhor.pontos
  // Campo pequeno demais: uma fileira logo abaixo ou acima do jogador
  const topo = y < h / 2 ? y + 60 : y - 60
  return Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) * w) / n, y: topo }))
}

// Opções em volta do jogador tocado. Fica dentro do Gramado (posição relativa).
// titular: com x e y em %; opcoes: [{ chave, rotulo, Icone, aoEscolher, destaque? }]
export default function MenuDoJogador({ titular, opcoes, aoFechar }) {
  const caixa = useRef(null)
  const [pontos, setPontos] = useState(null)
  const n = opcoes.length

  useLayoutEffect(() => {
    const campo = caixa.current
    const medir = () => {
      const { width: w, height: h } = campo.getBoundingClientRect()
      setPontos(posicoes((titular.x / 100) * w, (titular.y / 100) * h, w, h, n))
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(campo)
    return () => observador.disconnect()
  }, [titular.x, titular.y, n])

  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  return (
    <div ref={caixa} role="menu" aria-label={`Opções de ${titular.jogador?.nome ?? 'jogador'}`} className="absolute inset-0 z-20">
      {/* Toque fora fecha. O recorte deixa o jogador escolhido à vista */}
      <button
        type="button"
        aria-label="Fechar opções"
        onClick={aoFechar}
        className="absolute inset-0 size-full"
        style={{ background: `radial-gradient(circle at ${titular.x}% ${titular.y}%, rgb(0 0 0 / 0.1) 0 38px, rgb(0 0 0 / 0.72) 52px)` }}
      />
      {pontos &&
        opcoes.map(({ chave, rotulo, Icone, aoEscolher, destaque }, i) => (
          <button
            key={chave}
            type="button"
            role="menuitem"
            onClick={aoEscolher}
            className="absolute flex w-[60px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
            style={{ left: pontos[i].x, top: pontos[i].y }}
          >
            <span className={`flex size-10 items-center justify-center rounded-full border border-white/50 shadow-lg transition-transform hover:scale-110 ${destaque ? 'bg-amber-400 text-[#1c1300]' : 'bg-white text-[#064e36]'}`}>
              <Icone aria-hidden="true" className="size-5" />
            </span>
            <span className="text-[10px] leading-none font-bold whitespace-nowrap text-white [text-shadow:0_1px_3px_rgb(0_0_0)]">{rotulo}</span>
          </button>
        ))}
    </div>
  )
}
