import { moeda } from './formato.js'
import { lerValor } from './valores.js'

// Estado inicial do CompraNoFim. valor nulo = sem compra; sugestao: o que aparece se a pessoa escolher comprar
export const compraInicial = (valor, obrigatoria, sugestao) => ({
  modo: valor == null ? 'sem' : obrigatoria ? 'obrigacao' : 'opcao',
  texto: String(Math.round(Number(valor ?? sugestao ?? 0))),
})

export const compraPronta = (compra) => compra.modo === 'sem' || lerValor(compra.texto) > 0

// Parâmetros de pedir_emprestimo e oferecer_emprestimo
export const parametrosDaCompra = (compra) => ({
  p_opcao_compra: compra.modo === 'sem' ? null : lerValor(compra.texto),
  p_obrigatoria: compra.modo === 'obrigacao',
})

// "compra obrigatória por 8.000.000 ₵", "opção de compra por ...", "sem compra no fim"
export const textoDaCompra = (valor, obrigatoria) => (valor == null ? 'sem compra no fim' : `${obrigatoria ? 'compra obrigatória' : 'opção de compra'} por ${moeda(valor)}`)
