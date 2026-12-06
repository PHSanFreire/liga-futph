import { Briefcase, Coins, Search, Send, Shield, ShieldCheck, Star, Trophy } from 'lucide-react'

// Única fonte de verdade da navegação: a sidebar (desktop) e a barra inferior (celular) leem esta lista.
// principal: aparece direto na barra do celular; os demais vão para o "Mais". soAdmin: só para admin.
export const itensDeNavegacao = [
  { para: '/meu-clube', rotulo: 'Meu Clube', Icone: Star, principal: true },
  { para: '/liga', rotulo: 'Liga', Icone: Trophy, principal: true },
  { para: '/mercado', rotulo: 'Mercado', Icone: Briefcase, principal: true },
  { para: '/propostas', rotulo: 'Propostas', Icone: Send, principal: true },
  { para: '/clubes', rotulo: 'Clubes', Icone: Shield },
  { para: '/jogadores', rotulo: 'Jogadores', Icone: Search },
  { para: '/carteira', rotulo: 'Carteira', Icone: Coins },
  { para: '/admin', rotulo: 'Admin', Icone: ShieldCheck, soAdmin: true },
]

export const itensVisiveis = (admin) => itensDeNavegacao.filter((i) => !i.soAdmin || admin)

export const estaNaRota = (item, pathname) => pathname === item.para || pathname.startsWith(`${item.para}/`)
