// Instalação do app (PWA). O evento beforeinstallprompt pode disparar antes da tela montar,
// por isso ele é capturado aqui, no início (main.jsx), e guardado até alguém usar.
let evento = null
const ouvintes = new Set()
const avisar = () => ouvintes.forEach((f) => f())

export function iniciarInstalacao() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // o navegador não mostra o próprio banner; o botão do menu faz isso
    evento = e
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    evento = null
    avisar()
  })
}

export function assinarInstalacao(f) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

export const eventoGuardado = () => evento

export const jaInstalado = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

// iPhone/iPad não têm o evento: a instalação é manual, pelo menu Compartilhar do Safari
export const ehIos = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (/macintosh/i.test(window.navigator.userAgent) && window.navigator.maxTouchPoints > 1)

export async function instalarApp() {
  const guardado = evento
  if (!guardado) return
  evento = null // o evento só vale uma vez; o botão some
  avisar()
  try {
    await guardado.prompt()
  } catch {
    // o usuário pode instalar depois pelo menu do navegador
  }
}
