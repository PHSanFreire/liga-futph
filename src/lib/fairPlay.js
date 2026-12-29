import { data, moeda } from './formato.js'
import { supabase } from './supabase.js'

// RPC fair_play(): folha dos jogadores e receita mensal do meu clube. Nulo sem clube ou com a regra desligada (Admin > Fair play).
// modo 1 = só avisa. modo 2 = confere quando a janela abre ("proxima"): 1ª vez acima, multa; de novo na seguinte, multa e
// a janela inteira sem contratar ("impedido_ate"). seguidas: quantas conferências seguidas acima
export const buscarFairPlay = () => supabase.rpc('fair_play')

const PERTO = 0.85 // fica amarelo a partir de 85% do limite

// Folha em % da receita, somando um salário novo. nivel: 'ok' | 'perto' | 'passou'
export function situacaoFairPlay(fp, aMais = 0) {
  if (!fp || !(Number(fp.receita) > 0)) return null
  const pct = ((Number(fp.folha) + (Number(aMais) || 0)) / Number(fp.receita)) * 100
  const limite = Number(fp.limite_pct)
  return { pct: Math.round(pct), limite, nivel: pct > limite ? 'passou' : pct >= limite * PERTO ? 'perto' : 'ok' }
}

// Mesma conta de _fair_play_avaliar no banco
const multa = (fp, aMais) => Math.max(Number(fp.folha) + (Number(aMais) || 0) - (Number(fp.receita) * Number(fp.limite_pct)) / 100, 0) * Number(fp.multa_meses)

// O que acontece se a folha ficar assim até a próxima conferência
export function consequencia(fp, aMais = 0) {
  if (Number(fp.modo) !== 2) return 'Por enquanto é só um aviso, sem punição.'
  const base = `Se continuar assim em ${data(fp.proxima)}, o clube paga cerca de ${moeda(Math.round(multa(fp, aMais)))} de multa`
  return Number(fp.seguidas) >= 1 ? `${base} e fica a janela inteira sem contratar.` : `${base}.`
}
