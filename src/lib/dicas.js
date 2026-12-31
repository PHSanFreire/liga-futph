// Tela Dicas. Só entra aqui o que já funciona no jogo; mudou a regra em REGRAS.md, muda aqui também.
// para/ir: atalho opcional para a tela onde se faz aquilo
export const DICAS = [
  {
    titulo: 'Comece por aqui',
    itens: [
      ['A liga não para', 'Os dias passam sozinhos e os jogos são simulados. O que você decide vale a partir do próximo jogo, então deixe o time pronto antes.'],
      ['Primeiros passos', 'Confira a escalação, veja se falta alguém na comissão técnica e olhe as sugestões de quem contratar. Depois, passe em Minhas propostas todo dia.', '/meu-clube', 'Ir para Meu Clube'],
      ['Sem tempo?', 'Ligue a escalação automática. O treinador escolhe o time antes de cada jogo, troca machucados e poupa cansados.'],
    ],
  },
  {
    titulo: 'Comissão técnica',
    itens: [
      ['Como funciona a qualidade', 'Vai de 0 a 100, e 50 é o normal: acima ajuda, abaixo atrapalha. Cargo vago rende como alguém de 30. O salário dobra a cada 10 pontos, então nem sempre o melhor cabe no bolso.', '/mercado?aba=treinadores', 'Ver profissionais'],
      ['Treinador', 'É quem mais pesa. Um bom melhora o time inteiro e escala direito; um fraco deixa gente boa no banco. Jogar na formação preferida dele dá um ganho extra.'],
      ['Scout', 'Diz até onde um jogador pode chegar e sugere quem contratar. O bom erra pouco; o fraco pode fazer você pagar caro por quem não vai evoluir.'],
      ['Fisiologista e médico', 'O fisiologista faz o time cansar menos e se machucar menos. O médico encurta as lesões. Valem mais para quem joga copa e liga na mesma semana.'],
      ['Diretor', 'Consegue compras e salários um pouco mais baratos. Compensa quando você negocia muito.'],
      ['Olheiro', 'Acha garotos para a sua base, mais na região dele, e indica alguns para você decidir. Dá para ter até 5 pelo mundo, mas cada um a mais custa mais caro.'],
      ['Analista de desempenho', 'Ajuda nos jogos contra times do seu nível. Contra time muito mais forte ou mais fraco, quase não faz diferença.'],
      ['Psicólogo', 'Ajuda em mata-mata e quando o time vem de derrotas seguidas.'],
      ['Gerente comercial', 'Aumenta patrocínio e bilheteria.'],
    ],
  },
  {
    titulo: 'Escalação, cansaço e treino',
    itens: [
      ['Cada um no seu lugar', 'O jogador tem uma nota para cada posição. Fora da posição dele, a nota cai. Olhe a nota no campo, não só a nota geral.', '/meu-clube', 'Mexer no time'],
      ['Cansado joga pior', 'Jogar gasta energia e descansar recupera. Quem está cansado rende menos e se machuca mais. Tenha reservas de verdade, não só 11 bons.'],
      ['Poupe em jogo fácil', 'Com o rodízio ligado, o sistema troca parte dos titulares contra time fraco ou quando vem jogo grande. Marque uma ou duas competições que mais importam para você.'],
      ['Jogador chateado', 'Quem é bom e não joga fica de mau humor e pode pedir para sair. Dá para prometer mais jogos, mas cumpra. Muita gente chateada faz o time render menos.', '/meu-clube', 'Ver o vestiário'],
      ['Treino forte ou leve', 'O treino conta todo dia e acumula. O forte dá forma, mas desgasta e machuca: use nas pausas e alivie uma semana antes de voltar. A forma cai devagar, o desgaste some rápido. Em semana cheia, normal ou leve.'],
      ['Foco do treino', 'Melhora um setor e piora os outros dois. Leva umas duas semanas para fazer efeito, então não adianta mudar na véspera. Ataque combina com quem é favorito; defesa, com quem é mais fraco.'],
    ],
  },
  {
    titulo: 'Mercado',
    itens: [
      ['Comece pelas sugestões', 'Elas consideram as posições fracas do seu time e o dinheiro em caixa. Em Quem negociar, a comissão mostra quem está sobrando.', '/mercado?aba=sugestoes', 'Ver sugestões'],
      ['Olho na janela', 'O mercado abre de 1º de dezembro a 31 de março e de 1º de julho a 31 de agosto. Fechado, você já pode negociar e deixar tudo acertado: o jogador muda e o dinheiro sai no dia em que abrir. Multa e empréstimo só com ele aberto.'],
      ['O jogador também decide', 'Depois que os clubes se acertam, ele pode aceitar, pedir mais salário ou recusar. Pesam a força do clube, a divisão e se ele vai jogar.'],
      ['Peça mais', 'Dá para negociar até cinco rodadas, na compra, na venda e no empréstimo. Quem compra também pode oferecer um valor no meio do caminho, ou melhorar a oferta enquanto espera a resposta. Se exagerar, o outro clube pode desistir. Sem acordo, o comprador espera 14 dias da liga para tentar o mesmo jogador, a não ser que o vendedor libere.', '/mercado?aba=propostas', 'Minhas propostas'],
      ['Idade é dinheiro', 'Com a mesma nota, o jovem vale mais. A maioria chega ao auge entre 27 e 30 anos e depois cai. Vender antes da queda rende mais.'],
      ['Empréstimo', 'Boa saída para cobrir uma posição sem gastar muito. Os clubes emprestam reservas e jovens, nunca os titulares importantes, e o jogador precisa querer ir. Ele vai com mais facilidade se for jogar. Gostou de alguém emprestado a outro clube? Nos últimos 6 meses do empréstimo, dá para fazer proposta ao clube dono, e ele chega quando voltar.'],
      ['Empreste quem não joga', 'Reserva parado custa salário. Em Meu Clube, toque em Vender ou emprestar: o outro clube paga uma taxa e parte do salário, e ele volta no fim do prazo.', '/meu-clube', 'Ir para Meu Clube'],
      ['Rescindir custa caro', 'Você paga metade dos salários que faltam. Antes, tente colocar o jogador à venda.'],
      ['Cuidado com o contrato', 'Jogador com contrato vencido sai de graça. Renove antes, principalmente quem você quer vender. O Início avisa quando faltam 180 dias da liga, e fica vermelho nos últimos 60.'],
    ],
  },
  {
    titulo: 'Base e dinheiro',
    itens: [
      ['Paciência com a base', 'Os jovens chegam com nota baixa e crescem até o auge. Alguns viram craques, outros não vingam. Dá para subir ao profissional entre 16 e 18 anos.', '/base', 'Ver a base'],
      ['Encha o estádio', 'Time em boa fase leva mais gente. Ingresso barato enche e ajuda em casa; caro pode render mais, mas esvazia. Só amplie se o estádio estiver lotando.', '/meu-clube', 'Ir para Meu Clube'],
      ['Aposte de brincadeira', 'Na tela Bets, toque numa odd e aposte rake, que é fictício. Na múltipla, as odds se multiplicam, mas precisa acertar tudo. Também há dupla chance, gols, empate anula e campeão. No jogo do seu clube, só vale apostar na vitória dele.', '/jogos', 'Abrir Bets'],
      ['Olhe a folha', 'Os salários saem todo mês. Um craque pode caber na compra e não caber na folha. Deixe sempre alguns meses de salário em caixa.'],
      ['Não fique no vermelho', 'Clube com empréstimo de emergência em aberto não pode comprar ninguém.'],
    ],
  },
]
