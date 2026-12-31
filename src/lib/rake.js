import { qtdRake } from './formato.js'

// Avisa o cabeçalho (SaldoRake) que a carteira mudou
export const EVENTO_CARTEIRA = 'carteira-mudou'

// Rake aceita até 4 casas decimais ("12,5", "0.0001"). Devolve null se não entender.
export function lerRake(texto) {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null
  return Math.round(Number(limpo) * 10000) / 10000
}

// Por que ainda não dá para confirmar uma aposta deste valor; nulo quando está tudo certo. regras: resposta de minhas_apostas
export function avisoDaAposta(regras, valor) {
  const resta = Math.max(0, Number(regras.semana) - Number(regras.usado))
  const maximo = Math.min(Number(regras.max), Number(regras.saldo), resta)
  if (Number(regras.saldo) < Number(regras.min)) return 'Você está sem rake para apostar.'
  if (resta < Number(regras.min)) return `Você já apostou ${qtdRake(regras.usado)} rake nos últimos 7 dias da liga, que é o limite.`
  if (valor === null) return 'Digite quanto quer apostar.'
  if (valor < Number(regras.min)) return `A menor aposta é ${qtdRake(regras.min)} rake.`
  if (valor > maximo) return `Agora você pode apostar até ${qtdRake(maximo)} rake.`
  return null
}

// A cotação anda enquanto a troca acontece (comprar baixa, converter de volta sobe), então o valor é a
// soma ao longo da curva, a mesma conta do banco (_rake_area e _rake_area_inv).
// Em unidades da cotação cheia, com x = rake já convertido em Eurofic por todos.
function curvaDe(conta) {
  const { convertido, ref, elasticidade } = conta.curva
  const [x, r, e] = [Number(convertido), Number(ref), Number(elasticidade)]
  const area = (v) => (v <= 0 ? v : e === 1 ? r * Math.log((r + v) / r) : (r ** e * ((r + v) ** (1 - e) - r ** (1 - e))) / (1 - e))
  const inversa = (y) => (y <= 0 ? y : e === 1 ? r * (Math.exp(y / r) - 1) : ((y * (1 - e)) / r ** e + r ** (1 - e)) ** (1 / (1 - e)) - r)
  const alvo = (v) => (r / (r + Math.max(v, 0))) ** e
  const cheia = Number(conta.cotacao) / alvo(x)
  return { x, area, inversa, cotacaoEm: (v) => cheia * alvo(v), cheia }
}

// Prévia da compra de Eurofic (só informativa: o valor real vem da RPC)
export function previaCompra(rake, conta) {
  const taxaRake = Math.round(rake * Number(conta.taxa_compra_pct) * 100) / 10000
  const liquido = rake - taxaRake
  const { x, area, cotacaoEm, cheia } = curvaDe(conta)
  const eurofic = Math.floor(cheia * (area(x + liquido) - area(x)))
  return { taxaRake, eurofic, media: Math.round(eurofic / liquido), depois: Math.round(cotacaoEm(x + liquido)) }
}

// Prévia da conversão de Eurofic em rake
export function previaVenda(cr, conta) {
  const { x, area, inversa, cotacaoEm, cheia } = curvaDe(conta)
  const bruto = x - inversa(area(x) - cr / cheia)
  const taxa = Number(conta.taxa_saida_pct) / 100
  return { imposto: Math.round(bruto * taxa * 10000) / 10000, rake: Math.floor(bruto * (1 - taxa) * 10000) / 10000, media: Math.round(cr / bruto), depois: Math.round(cotacaoEm(x - bruto)) }
}
