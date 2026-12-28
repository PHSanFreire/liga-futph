import { useEffect, useRef, useState } from 'react'

const VELOCIDADE = 28 // pixels por segundo

// Itens numa linha só, passando devagar para o lado. Se tudo couber na tela, fica parada.
// Para com o mouse em cima, com o dedo ou com o foco, e dá para arrastar. Com "reduzir movimento" no aparelho, fica parada.
// itens: [{ chave, no }]; repetir: quantas vezes a lista se repete antes da volta (enche a tela quando há poucos)
export default function FaixaRolante({ itens, rotulo, repetir = 1, className = '' }) {
  const caixa = useRef(null)
  const grupo = useRef(null)
  const parada = useRef(0)
  const [passa, setPassa] = useState(false)

  useEffect(() => {
    if (!caixa.current || !grupo.current) return undefined
    // Ao trocar de tela o aviso de tamanho ainda pode chegar uma vez, já sem os elementos
    const medir = () => grupo.current && caixa.current && setPassa(grupo.current.offsetWidth > caixa.current.clientWidth + 1)
    const observador = new ResizeObserver(medir)
    observador.observe(caixa.current)
    observador.observe(grupo.current)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    const el = caixa.current
    if (!el || !passa || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let quadro
    let antes = performance.now()
    let x = el.scrollLeft
    const andar = (agora) => {
      const passou = Math.min(agora - antes, 100)
      antes = agora
      if (agora < parada.current) x = el.scrollLeft
      else {
        x += (VELOCIDADE * passou) / 1000
        // O grupo vem duas vezes: ao passar do primeiro, volta ao começo sem salto
        const volta = el.scrollWidth / 2
        if (x >= volta) x -= volta
        el.scrollLeft = x
      }
      quadro = requestAnimationFrame(andar)
    }
    quadro = requestAnimationFrame(andar)
    return () => cancelAnimationFrame(quadro)
  }, [passa])

  const segurar = () => (parada.current = Infinity)
  const soltar = (ms) => () => (parada.current = performance.now() + ms)
  const fila = Array.from({ length: repetir }, () => itens).flat()

  return (
    <div
      ref={caixa}
      role="region"
      aria-label={rotulo}
      onMouseEnter={segurar}
      onMouseLeave={soltar(300)}
      onTouchStart={segurar}
      onTouchEnd={soltar(2500)}
      onTouchCancel={soltar(2500)}
      onFocus={segurar}
      onBlur={soltar(300)}
      className={`relative flex min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {(passa ? [0, 1] : [0]).map((copia) => (
        <ul key={copia} ref={copia === 0 ? grupo : undefined} className="flex w-max shrink-0">
          {fila.map(({ chave, no }, i) => (
            <li key={`${chave}-${i}`} aria-hidden={copia === 1 || i >= itens.length} inert={copia === 1 || i >= itens.length} className="shrink-0 pr-2">
              {no}
            </li>
          ))}
        </ul>
      ))}
    </div>
  )
}
