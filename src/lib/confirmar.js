// Pergunta de confirmação com a cara do app, no lugar de window.confirm.
//   if (!(await confirmar('Vender o clube? Não dá para desfazer.', { perigo: true }))) return
// O texto até o primeiro "?" vira título; o resto, explicação. O botão usa o verbo do começo
// da pergunta ("Vender"); ok troca esse texto. perigo: botão vermelho e foco no "Voltar".
let abrir = null

// Só components/Confirmacao.jsx registra; ele fica montado uma vez, em main.jsx
export function registrarConfirmacao(funcao) {
  abrir = funcao
  return () => {
    if (abrir === funcao) abrir = null
  }
}

const verboDe = (titulo) => {
  const palavra = titulo.split(' ')[0]
  return /^[A-ZÀ-Ý][a-zà-ÿ]+r$/.test(palavra) ? palavra : 'Confirmar'
}

export function confirmar(texto, { perigo = false, ok } = {}) {
  // Sem a janela montada, na dúvida não faz nada
  if (!abrir) return Promise.resolve(false)
  const fim = texto.indexOf('?')
  const titulo = fim === -1 ? texto : texto.slice(0, fim + 1)
  const detalhe = fim === -1 ? '' : texto.slice(fim + 1).trim()
  return new Promise((responder) => abrir({ titulo, detalhe, perigo, ok: ok ?? verboDe(titulo), responder }))
}
