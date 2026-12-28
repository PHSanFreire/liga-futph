// Máximo de contrapropostas numa negociação (parâmetro negociacao_rodadas no banco, que é quem confere)
export const RODADAS = 5

// Último valor que o vendedor pediu: um pedido novo não pode passar dele
export const ultimoPedido = (conversa) => conversa?.findLast((p) => p.q === 'vendedor' && p.t === 'pedido')?.v ?? null
