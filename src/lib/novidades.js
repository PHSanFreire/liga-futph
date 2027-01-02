// O que mudou no jogo, do mais novo para o mais antigo. Escreva junto com a mudança: aparece quando o app é publicado.
// id: sobe de um em um e nunca se repete; dia: data real; para: onde a pessoa usa a novidade
export const NOVIDADES = [
  { id: 32, dia: '2027-01-02', titulo: 'Clube parado volta para a máquina', texto: 'Quem fica 7 dias de verdade sem mexer no clube recebe um aviso; com 14, o último; com 21, perde o clube e recebe o valor dele na carteira. Só olhar não conta: escale, treine ou negocie. Vai viajar? Fale com a organização.', para: '/meu-clube#escalacao', botao: 'Abrir meu clube' },
  { id: 31, dia: '2027-01-02', titulo: 'Novos impostos', texto: 'Compra cara paga mais: 5% até 10 mi, 10% na parte de 10 a 30 mi e 15% acima disso. E todo mês da liga, 1% sobre o que passar de 100 mi em caixa. O que você já tinha combinado continua nos 5%.', para: '/liga?aba=regulamento', botao: 'Ver o regulamento' },
  { id: 30, dia: '2027-01-02', titulo: 'Prêmios bem maiores', texto: 'O título da Série A passa a valer de 8,6 a 19,5 mi, conforme a força da superliga, e o da Liga dos Campeões, 30 mi. Agora também recebe quem cai nas oitavas, nas quartas e na semifinal. Já vale nesta temporada.', para: '/liga?aba=regulamento', botao: 'Ver os prêmios' },
  { id: 29, dia: '2027-01-01', titulo: 'Calendário de jogos', texto: 'Em Notícias, abra Calendário de jogos: a semana inteira no alto e, embaixo, os jogos do dia por horário, com a competição e a hora real. Dá para ver só os da turma ou só os seus.', para: '/noticias?ver=calendario', botao: 'Abrir o calendário' },
  { id: 28, dia: '2027-01-01', titulo: 'Marque várias posições na busca', texto: 'Procurando um lateral direito que também seja zagueiro? Marque RB e CB e escolha As duas. Vale em Jogadores, Elencos, Agentes livres e Fim de contrato.', para: '/mercado?aba=elencos', botao: 'Abrir o Mercado' },
  { id: 27, dia: '2027-01-01', titulo: 'Pedir demais irrita o comprador', texto: 'Quando um clube da máquina quer seu jogador e você pede muito acima, ele pode largar a negociação logo na primeira resposta. Insistir também cansa. Alguns têm mais paciência que outros.', para: '/mercado?aba=propostas', botao: 'Ver minhas propostas' },
  { id: 26, dia: '2027-01-01', titulo: 'Negociações em sigilo', texto: 'Parte das negociações agora corre escondida: o resto da liga só descobre quando ela termina. É sorteio: em certos períodos são muitas, em outros, poucas. As suas mostram a marca Em sigilo.', para: '/mercado?aba=propostas', botao: 'Ver minhas propostas' },
  { id: 25, dia: '2027-01-01', titulo: 'O aviso abre no lugar certo', texto: 'Toque no aviso do celular e caia direto no jogo, na proposta ou no jogador. E dá para comprar contando com o dinheiro das vendas que você já fechou.', para: '/mercado?aba=propostas', botao: 'Ver minhas propostas' },
  { id: 24, dia: '2027-01-01', titulo: 'Tela completa do jogo', texto: 'Veja como foi cada partida: resumo, gols e trocas minuto a minuto, campinho com as notas dos dois times e a tabela. Toque em um jogo e depois em Ver o jogo completo.', para: '/', botao: 'Ver meus jogos' },
  { id: 23, dia: '2026-12-31', titulo: 'Negócio fechado vira notícia', texto: 'Quando uma contratação de peso é acertada antes da hora, ela sai nas Notícias com o dia em que o jogador chega.', para: '/noticias', botao: 'Abrir Notícias' },
  { id: 22, dia: '2026-12-31', titulo: 'Proposta por jogador emprestado', texto: 'Nos últimos 6 meses do empréstimo, você já pode fazer proposta ao clube dono. O jogador chega quando o empréstimo acabar. Se houver opção de compra, a preferência é de quem está com ele.', para: '/mercado?aba=elencos', botao: 'Abrir o Mercado' },
  { id: 21, dia: '2026-12-31', titulo: 'Até 5 olheiros pelo mundo', texto: 'Cada olheiro procura mais na região dele. Quando acha um garoto, ele indica, e você decide se chama para a base. As vagas são por temporada.', para: '/mercado?aba=treinadores&cargo=olheiro', botao: 'Ver olheiros' },
  { id: 20, dia: '2026-12-31', titulo: 'Prêmio maior nas apostas', texto: 'O prêmio máximo era 10 rake. Agora são 20 mais o lucro da casa, até 30. Se a odd passar disso, o cupom avisa antes de você confirmar.', para: '/jogos?aba=casa', botao: 'Ver a casa' },
  { id: 19, dia: '2026-12-31', titulo: 'Novas apostas em Bets', texto: 'Agora dá para palpitar em dupla chance, gols (mais ou menos de 1,5, 2,5 e 3,5), empate anula, os dois times marcam e quem vai ser campeão. É tudo em rake, de brincadeira.', para: '/jogos', botao: 'Abrir Bets' },
  { id: 18, dia: '2026-12-31', titulo: 'Classificação da fase de liga', texto: 'Na Liga dos Campeões e na Liga Continental, a tabela final da fase de liga continua aberta durante o mata-mata.', para: '/liga', botao: 'Abrir Competições' },
  { id: 17, dia: '2026-12-30', titulo: 'Convide seus amigos', texto: 'Cada um pode chamar até 3. Seu amigo já começa com dinheiro para comprar um clube, e você ganha até 10 rake por amigo que jogar de verdade.', para: '/', botao: 'Convidar no Início' },
  { id: 16, dia: '2026-12-30', titulo: 'Reservas em ordem de posição', texto: 'O banco agora vai do goleiro ao centroavante. Na mesma posição, a maior nota vem primeiro.', para: '/meu-clube#escalacao', botao: 'Ver meu banco' },
  { id: 15, dia: '2026-12-30', titulo: 'A base agora revela o ano todo', texto: 'Jovens surgem a qualquer momento, não só na virada. Você recebe um aviso quando seu clube recruta alguém, e quem chama a atenção vira notícia. Mas nem todos vingam.', para: '/meu-clube#base', botao: 'Ver minha base' },
  { id: 14, dia: '2026-12-30', titulo: 'Vestiário mais claro', texto: 'Quem já joga o que esperava não aparece mais cobrando minutos. Promessa que você está cumprindo fica marcada como em dia.', para: '/meu-clube#vestiario', botao: 'Abrir o Vestiário' },
  { id: 13, dia: '2026-12-30', titulo: 'Atalho para as renovações', texto: 'No Meu Clube, toque em Renovações. O número mostra quantos contratos estão perto do fim, e tocar no jogador já abre a conversa.', para: '/meu-clube', botao: 'Abrir o Meu Clube' },
  { id: 12, dia: '2026-12-30', titulo: 'Ouça a comissão antes de renovar', texto: 'Treinador, analista, scout, diretor, médico, fisiologista, psicólogo e olheiro dizem o que acham da renovação, com sugestão de salário e prazo. Quem decide é você.', para: '/mercado?aba=contratos&meus=1', botao: 'Ver contratos do meu elenco' },
  { id: 11, dia: '2026-12-30', titulo: 'Renovar agora é negociar', texto: 'O jogador diz quanto quer ganhar para renovar. Você pode oferecer menos, mas ele pode recusar, e na terceira recusa a conversa esfria. Alguns não querem ficar. Comece cedo: perto do fim do contrato ele pede mais.', para: '/mercado?aba=contratos&meus=1', botao: 'Ver contratos do meu elenco' },
  { id: 10, dia: '2026-12-30', titulo: 'Trocar jogador ficou mais fácil', texto: 'Ao tocar em Substituir, quem faz a função aparece primeiro e em destaque. Ao pôr um reserva no time, o campo destaca os titulares que jogam na função dele.', para: '/meu-clube#escalacao', botao: 'Abrir a escalação' },
  { id: 9, dia: '2026-12-30', titulo: 'Os clubes agora brigam para renovar', texto: 'Clube da máquina negocia renovação durante o contrato, sem data certa. O jogador pede aumento, a conversa pode travar e alguns não querem ficar. Acompanhe nas notícias e na lista de fim de contrato.', para: '/mercado?aba=contratos', botao: 'Ver quem está no fim do contrato' },
  { id: 8, dia: '2026-12-30', titulo: 'Leve jogador em fim de contrato', texto: 'Quando faltam 6 meses para o contrato acabar, o jogador pode assinar com outro clube sem o dele receber nada. Os primeiros abrem na virada para 2028 na liga. Já dá para ver a lista e planejar, inclusive quem é do seu elenco.', para: '/mercado?aba=contratos', botao: 'Ver quem está no fim do contrato' },
  { id: 7, dia: '2026-12-30', titulo: 'Veja as finanças do seu clube', texto: 'No Meu Clube, toque em Finanças: os meses lado a lado, quanto cada jogador ganha e quanto ele pesa na folha.', para: '/meu-clube', botao: 'Abrir o Meu Clube' },
  { id: 6, dia: '2026-12-30', titulo: 'Agora são até 5 propostas abertas', texto: 'Compra e empréstimo contam juntos. Quem desiste de um jogador depois de 10 minutos só tenta de novo quando a janela virar.', para: '/mercado?aba=propostas', botao: 'Ver minhas propostas' },
  { id: 5, dia: '2026-12-30', titulo: 'Jogador disputado pode pedir aumento', texto: 'Se dois clubes ou mais fizerem propostas sérias por ele, pode pedir até 20% a mais. Você decide no Meu Clube.', para: '/meu-clube', botao: 'Abrir o Meu Clube' },
  { id: 4, dia: '2026-12-29', titulo: 'Negocie a multa com o jogador', texto: 'As multas subiram e agora acompanham o salário. Depois de acertar com o clube, você escolhe o tamanho da multa e o jogador diz se aceita.', para: '/mercado?aba=propostas', botao: 'Ver minhas propostas' },
  { id: 3, dia: '2026-12-29', titulo: 'Empréstimo com compra no fim', texto: 'Ao pedir ou oferecer um empréstimo, dá para combinar opção ou obrigação de compra, com o preço já acertado.', para: '/mercado', botao: 'Abrir o Mercado' },
  { id: 2, dia: '2026-12-29', titulo: 'Jogador pode anunciar a aposentadoria', texto: 'Alguns veteranos avisam que vão parar no fim da temporada. Na proposta, o jogo mostra quando há esse risco.', para: '/mercado', botao: 'Abrir o Mercado' },
  { id: 1, dia: '2026-12-29', titulo: 'Os clubes da turma numa tela só', texto: 'Veja quem comanda cada clube e quem cada um contratou ou vendeu.', para: '/donos', botao: 'Ver os donos' },
]

const CHAVE = 'novidades-vistas'

// Última novidade que esta pessoa já abriu neste aparelho. localStorage pode estar bloqueado
function ultimaVista() {
  try {
    return Number(localStorage.getItem(CHAVE)) || 0
  } catch {
    return 0
  }
}

export const naoVistas = () => {
  const vista = ultimaVista()
  return NOVIDADES.filter((n) => n.id > vista)
}

export function marcarVistas() {
  try {
    localStorage.setItem(CHAVE, String(NOVIDADES[0].id))
  } catch {
    // sem localStorage: o cartão volta na próxima visita
  }
}

// Para a barrinha de notícias: só as dos últimos 3 dias
export const novidadesRecentes = (limite = 3) => NOVIDADES.filter((n) => Date.now() - new Date(`${n.dia}T00:00:00`).getTime() < 4 * 24 * 60 * 60 * 1000).slice(0, limite)
