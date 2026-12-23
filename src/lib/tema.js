// Tema claro ou escuro, guardado só neste aparelho. Sem escolha, vale o escuro.
// O index.html aplica o tema salvo antes de a tela aparecer (sem piscar); se mudar a chave
// ou as cores do fundo aqui, mude lá também.
const CHAVE = 'futph-tema'
const FUNDO = { claro: '#ffffff', escuro: '#05060f' }

export const temaAtual = () => (document.documentElement.dataset.tema === 'claro' ? 'claro' : 'escuro')

export function definirTema(tema) {
  document.documentElement.dataset.tema = tema
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FUNDO[tema])
  try {
    localStorage.setItem(CHAVE, tema)
  } catch {
    // Sem armazenamento (aba anônima): vale até fechar o app
  }
}
