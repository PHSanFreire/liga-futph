import { useEffect, useRef } from 'react'

const VELOCIDADE = 25 // px por segundo
const ESPERA_NO_FIM = 3000
const ESPERA_NO_TOPO = 1000
const RETOMADA = 5000 // sem interação por tanto tempo, volta a rolar
const DURACAO_DA_VOLTA = 1500

const suave = (t) => t * t * (3 - 2 * t)

// Auto-rolagem lenta (como letreiro de notícias) de um contêiner com overflow vertical.
// Devolve a ref do contêiner. ativa: liga/desliga; recarga: muda quando a lista é recarregada
// (volta ao topo suavemente). A rolagem usa scrollTop, então cliques e toques seguem normais.
export function useAutoRolagem({ ativa, recarga }) {
  const ref = useRef(null)
  const estado = useRef({ pausaAte: 0, mouseEmCima: false, tocando: false })
  const fase = useRef({ nome: 'descendo', pos: 0, ate: 0, de: 0, inicio: 0 })

  // Interação do usuário pausa; passados 5 s sem mexer, volta
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const e = estado.current
    const pausar = () => {
      e.pausaAte = Date.now() + RETOMADA
    }
    const tocar = () => {
      e.tocando = true
      pausar()
    }
    const soltar = () => {
      e.tocando = false
      pausar()
    }
    const entrar = (ev) => {
      if (ev.pointerType === 'mouse') e.mouseEmCima = true
    }
    const sair = (ev) => {
      if (ev.pointerType === 'mouse') e.mouseEmCima = false
    }
    const eventos = [
      ['wheel', pausar],
      ['pointerdown', pausar],
      ['touchstart', tocar],
      ['touchmove', pausar],
      ['touchend', soltar],
      ['touchcancel', soltar],
      ['keydown', pausar],
      ['focusin', pausar],
      ['pointerenter', entrar],
      ['pointerleave', sair],
    ]
    for (const [nome, funcao] of eventos) el.addEventListener(nome, funcao, { passive: true })
    return () => {
      for (const [nome, funcao] of eventos) el.removeEventListener(nome, funcao)
    }
  }, [])

  // Lista recarregada (novo dia): volta ao topo sem salto
  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    const el = ref.current
    if (!el || el.scrollTop < 1) return
    fase.current = { nome: 'voltando', pos: el.scrollTop, ate: 0, de: el.scrollTop, inicio: performance.now() }
  }, [recarga])

  useEffect(() => {
    if (!ativa) return undefined
    let id = 0
    let ultimo = performance.now()

    function quadro(agora) {
      id = requestAnimationFrame(quadro)
      const dt = Math.min(agora - ultimo, 100)
      ultimo = agora
      const el = ref.current
      if (!el || document.hidden) return
      // Cabe tudo na tela: nada para rolar
      const maximo = el.scrollHeight - el.clientHeight
      if (maximo <= 1) return

      const f = fase.current
      const e = estado.current
      const cartaoAberto = el.querySelector('[aria-expanded="true"]') !== null
      if (e.tocando || e.mouseEmCima || cartaoAberto || Date.now() < e.pausaAte) {
        // Parado: guarda onde o usuário deixou e retoma dali
        f.pos = el.scrollTop
        if (f.nome !== 'descendo') f.nome = 'descendo'
        return
      }

      if (f.nome === 'descendo') {
        f.pos = Math.min(f.pos + (VELOCIDADE * dt) / 1000, maximo)
        el.scrollTop = f.pos
        if (f.pos >= maximo) {
          f.nome = 'fim'
          f.ate = Date.now() + ESPERA_NO_FIM
        }
      } else if (f.nome === 'fim') {
        if (Date.now() >= f.ate) {
          fase.current = { nome: 'voltando', pos: el.scrollTop, ate: 0, de: el.scrollTop, inicio: agora }
        }
      } else if (f.nome === 'voltando') {
        const t = Math.min((agora - f.inicio) / DURACAO_DA_VOLTA, 1)
        el.scrollTop = f.de * (1 - suave(t))
        if (t >= 1) fase.current = { nome: 'topo', pos: 0, ate: Date.now() + ESPERA_NO_TOPO, de: 0, inicio: 0 }
      } else if (Date.now() >= f.ate) {
        fase.current = { nome: 'descendo', pos: el.scrollTop, ate: 0, de: 0, inicio: 0 }
      }
    }

    id = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(id)
  }, [ativa])

  return ref
}
