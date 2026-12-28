import { Briefcase, Coins, Dices, House, Lightbulb, Newspaper, Search, Shield, ShieldCheck, Sprout, Star, Trophy } from 'lucide-react'

// Única fonte de verdade da navegação: a sidebar (desktop) e a barra inferior (celular) leem esta lista.
// principal: aparece direto na barra do celular; os demais vão para o "Mais". soAdmin: só para admin.
// centro: no celular fica no meio da barra (a lista abaixo manda só no desktop).
export const itensDeNavegacao = [
  { para: '/', rotulo: 'Início', Icone: House, principal: true, centro: true },
  { para: '/meu-clube', rotulo: 'Meu Clube', Icone: Star, principal: true, selo: 'alertas' },
  { para: '/liga', rotulo: 'Competições', Icone: Trophy, principal: true },
  { para: '/mercado', rotulo: 'Mercado', Icone: Briefcase, principal: true, selo: 'propostas' },
  { para: '/jogos', rotulo: 'Bets', Icone: Dices },
  { para: '/noticias', rotulo: 'Notícias', Icone: Newspaper },
  { para: '/clubes', rotulo: 'Clubes', Icone: Shield },
  { para: '/jogadores', rotulo: 'Jogadores', Icone: Search },
  { para: '/base', rotulo: 'Base', Icone: Sprout },
  { para: '/carteira', rotulo: 'Carteira', Icone: Coins, selo: 'vendas' },
  { para: '/dicas', rotulo: 'Dicas', Icone: Lightbulb },
  { para: '/admin', rotulo: 'Admin', Icone: ShieldCheck, soAdmin: true },
]

// Telas principais do celular, com a roda no topo. As setas da roda seguem esta ordem, em círculo
export const telasComRoda = ['/', '/meu-clube', '/liga', '/mercado']

export const itensVisiveis = (admin) => itensDeNavegacao.filter((i) => !i.soAdmin || admin)

export const estaNaRota = (item, pathname) => pathname === item.para || (item.para !== '/' && pathname.startsWith(`${item.para}/`))

// Itens da barra do celular, com o "centro" no meio (contando o botão Mais no fim)
export function ordemDaBarra(principais) {
  const outros = principais.filter((i) => !i.centro)
  const centro = principais.filter((i) => i.centro)
  outros.splice(Math.floor((principais.length + 1) / 2), 0, ...centro)
  return outros
}
