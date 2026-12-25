// Avisa o cabeçalho (SaldoRake) que a carteira mudou
export const EVENTO_CARTEIRA = 'carteira-mudou'

// Rake aceita até 4 casas decimais ("12,5", "0.0001"). Devolve null se não entender.
export function lerRake(texto) {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null
  return Math.round(Number(limpo) * 10000) / 10000
}

// Prévia da compra de Eurofic (só informativa: o valor real vem da RPC)
export function previaCompra(rake, conta) {
  const taxa = Number(conta.taxa_compra_pct) / 100
  const taxaRake = Math.round(rake * taxa * 10000) / 10000
  return { taxaRake, eurofic: Math.floor(rake * (1 - taxa) * Number(conta.cotacao)) }
}

// Prévia da conversão de Eurofic em rake
export function previaVenda(cr, conta) {
  const bruto = cr / Number(conta.cotacao)
  const taxa = Number(conta.taxa_saida_pct) / 100
  return { imposto: Math.round(bruto * taxa * 10000) / 10000, rake: Math.floor(bruto * (1 - taxa) * 10000) / 10000 }
}
