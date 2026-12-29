import { Briefcase, Coins, Dices, House, Lightbulb, Newspaper, Search, Shield, ShieldCheck, Sprout, Star, Trophy, Users } from 'lucide-react'

// Única fonte de verdade da navegação: o menu e os links do topo (computador) leem esta lista.
// principal: aparece direto no topo do computador; os demais ficam no menu. soAdmin: só para admin.
export const itensDeNavegacao = [
  { para: '/', rotulo: 'Início', Icone: House, principal: true },
  { para: '/meu-clube', rotulo: 'Meu Clube', Icone: Star, principal: true, selo: 'alertas' },
  { para: '/liga', rotulo: 'Competições', Icone: Trophy, principal: true },
  { para: '/mercado', rotulo: 'Mercado', Icone: Briefcase, principal: true, selo: 'propostas' },
  { para: '/donos', rotulo: 'Donos', Icone: Users },
  { para: '/jogos', rotulo: 'Bets', Icone: Dices },
  { para: '/noticias', rotulo: 'Notícias', Icone: Newspaper },
  { para: '/clubes', rotulo: 'Clubes', Icone: Shield },
  { para: '/jogadores', rotulo: 'Jogadores', Icone: Search },
  { para: '/base', rotulo: 'Base', Icone: Sprout },
  { para: '/carteira', rotulo: 'Carteira', Icone: Coins, selo: 'vendas' },
  { para: '/dicas', rotulo: 'Dicas', Icone: Lightbulb },
  { para: '/admin', rotulo: 'Admin', Icone: ShieldCheck, soAdmin: true },
]

// Telas principais, com a roda no topo. As setas da roda seguem esta ordem, em círculo
export const telasComRoda = ['/', '/meu-clube', '/liga', '/mercado']

export const itensVisiveis = (admin) => itensDeNavegacao.filter((i) => !i.soAdmin || admin)
