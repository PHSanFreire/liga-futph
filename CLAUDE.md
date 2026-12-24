# CLAUDE.md — Liga FutPH

Liga contínua de futebol fictícia entre ~12 amigos (Liga FutPH v2). 72 clubes de nomes inventados e sem escudo, jogadores reais do EA FC, moeda "₵", Elo, partidas simuladas, contratos, transferências, empréstimos e clubes-máquina (CPU).

## Quem é o dono
PH (Paulo Henrique), Piritiba-BA, dev autodidata. Windows + PowerShell. Fala português do Brasil.
- Respostas diretas e firmes. Aponte riscos e furos, sem elogio.
- Entregue arquivos COMPLETOS (nunca diff ou trecho).
- Funcional e mobile primeiro; estética depois.
- Comandos PowerShell com `;` (não `&&`).
- Não faça commit sozinho. Deploy do PH: `git add .; git commit -m "msg"; git push`.
- Ao terminar: rode build e lint e reporte os arquivos alterados em lista curta.

## Manutenção deste arquivo
Ao terminar qualquer tarefa que mude estrutura de pastas, tela, regra de negócio, RPC usada ou comportamento descrito neste arquivo, atualize o CLAUDE.md no mesmo trabalho, antes de reportar. Mantenha o arquivo enxuto: substitua informação velha em vez de acumular.

## Stack
React + Vite + Tailwind v4 + Supabase + Vercel (liga-futph.vercel.app).
Repo: PHSanFreire/liga-futph, pasta `app`. Supabase: projeto FutPH, id `amkevysfkmaycnolicby`.
NUNCA mexer no projeto sumare-market.

## Divisão de trabalho
- **Banco (Supabase)**: feito pelo Claude no chat, via migrations. NÃO altere o banco nem crie migrations no Claude Code. Se a tela precisar de algo que o banco não entrega, pare e peça.
- **Front-end**: feito aqui. Só chame RPCs/views que o prompt cita. Não invente colunas.

## Estrutura do front (src)
- `Layout.jsx`: sidebar (desktop) + barra inferior e sheet "Mais" (mobile). Admin fica visível no "Mais".
- `lib/navegacao.js`: itens de navegação. `lib/formato.js`: formatação de ₵, datas (dd/mm/aa).
- `components/ui/*`: Card, NotaBadge, Tabs, Stat, SectionTitle, Skeleton, EmptyState. Use sempre estes.
- `index.css`: tokens (Rajdhani + Inter; paleta #05060f / #00e08a / #22d3ee). Estética gamer.
- Tema claro/escuro: `lib/tema.js` + `components/SeletorTema.jsx` (celular: Mais; computador: rodapé do menu). Escolha por aparelho (localStorage `futph-tema`, padrão escuro), aplicada antes da pintura pelo script do `index.html`. O claro só redefine as variáveis em `:root[data-tema="claro"]`: nas telas use sempre as classes da paleta, nunca cor fixa (hex); cor nova precisa de valor nos dois temas.
- Páginas principais: Notícias (tela inicial `/`, `pages/Noticias.jsx`), Meu Clube, Competições (rota `/liga`: Competições, Artilharia, Campeões, Desfalques, Regulamento, Meu Time, Notícias), Mercado (Negociações com Em curso > Liga toda/Recebidas/Enviadas, Concluídas, Recusadas; Agentes livres; Elencos), Clubes, Jogadores, Base, Carteira, Admin (Tempo, Convites, Usuários, Clubes, Nomes, Escudos, Rake, Nacionalidades, Parâmetros).
- Peças relevantes: BuscaJogador, Chaveamento, Artilharia, Negociacoes, CartaoProposta, `hooks/useAcoesProposta.js`, EscolherClube, admin/Rake, admin/Nacionalidades, CambioRake, ClubeCarteira, VendasClube, CotacaoRake, Bandeira, FichaDaDisputa.
- `components/GraficoLinha.jsx`: gráfico SVG sem biblioteca (Carteira 30 dias, Admin Rake 90 dias). Mede a largura real do contêiner (ResizeObserver) e desenha em px: texto fixo em 12px, margem esquerda calculada pelo maior rótulo, eixo Y compacto ("10 mi"), tooltip com valor completo em ₵.

## Superligas e séries
- 6 superligas independentes × 3 séries: A 16, B 16, C 12 (`clubes.superliga_id` + `clubes.nivel` 1/2/3; `clubes.grupo` é nulo). Turno e returno: 30 rodadas na A e na B, 22 na C. Desempate: pontos, vitórias, saldo, gols pró, sorteio.
- Acesso/queda: A cai 2. B: 1º sobe, 2º×3º decidem a outra vaga, 2 caem. C: 1º sobe, 2º×3º decidem a outra, ninguém cai. Regras lidas de `divisoes` (`sobe_direto`, `sobe_playoff` = nº de clubes no playoff, `cai`) em `lib/divisoes.js` (`zonaDa`, `montarTabela`): verde sobe, amarelo playoff, vermelho cai.
- Navegação: `/liga` abre a grade `components/ListaCompeticoes.jsx` (do seu clube, continentais, superligas com A/B/C/Copa). Cada competição tem página própria, sem as abas do topo: `SeletorCompeticao` (voltar à grade, nome, irmãs) + abas da competição. Série: `?aba=tabela|jogos|playoffs|artilharia&liga=id&div=nivel` (`hooks/useCompeticao.js`; Playoffs só onde `sobe_playoff` > 0). Copa: `?aba=copas&copa=codigo&liga=id`. Endereços montados só em `lib/competicoes.js`; links antigos `/liga?liga=&div=` abrem a tabela.
- Artilharia geral (`?aba=chuteira`, `components/ArtilhariaGeral.jsx`): RPC `artilharia_geral(p_temp, p_ordem, p_limite)`, `p_ordem` = pontos (Chuteira de Ouro) / gols / assistencias, soma liga, playoff e copas. Pesos por gol na tabela `chuteira_pesos(tipo, superliga_id, nivel, peso)`. Lista de superligas: tabela `superligas(id, nome)` (`lib/superligas.js`).
- Tabela: `temporada_clubes` + view `classificacao`, filtradas por temporada, `superliga_id` e `nivel`. Sem temporada, mostra os clubes da série zerados em ordem alfabética. Jogos: `partidas` por `superliga_id` + `nivel`. Artilharia: `artilharia_temporada` não tem superliga, filtra por `clube_id`.
- Playoff (`partidas.fase='playoff'`, `perna` 1 e 2): ida com mando do 3º, volta com mando do 2º, sem gol fora, empate no agregado em pênaltis (`vencedor_penaltis_id` da volta), 3 e 7 dias após a última rodada às 18h. Agregado calculado no front (`lib/playoffs.js`), exibido só com as duas pernas jogadas. `components/Playoffs.jsx` aparece na aba Playoffs e abaixo da tabela.
- Liga > Regulamento (`components/Regulamento.jsx`): tabela `regulamento(ordem, secao, titulo, texto)`, agrupada por `secao`.
- Fim da temporada: `temporada_clubes.resultado` (promovido/rebaixado/permaneceu) vira selo ▲/▼ na tabela encerrada.
- Tela PROVISÓRIA "Clubes inseridos" (`/clubes/inseridos`, `pages/ClubesInseridos.jsx`, link no topo de Clubes), só visualização. RPCs `estrutura_superligas()` e `estrutura_elenco(p_clube)`.
- Nome/sigla da superliga: `lib/superligas.js` (`nomeCurto`, `siglaDa` = 3 letras, `textoSuperligaSerie` = "Britânica · Série A") e `hooks/useSuperligas.js`. `grupos_nomes` não é mais usada.
- Filtros por superliga + série: Desfalques, Clubes (`?liga=&serie=`), Mercado > Elencos e Escolher clube (chips `SeletorSuperliga comTodas`, abre em "Todas", mais série e país; `clubes_a_venda` não devolve superliga, vem de `clubes.superliga_id`). Campeões e histórico do clube são separados por superliga (`titulos_clubes` não tem superliga: usa a do clube).

## Copas
- Por temporada: 6 Copas Nacionais (`copas.codigo='nacional'` + `superliga_id`, 44 clubes; etapas previa [12 confrontos], r32 ["16 avos"], r16, qf, sf em ida e volta, final em jogo único) e 2 continentais únicas sem `superliga_id` (`champions` = Liga dos Campeões, `continental` = Liga Continental; 36 clubes, 6 por superliga; tabela `superliga_vagas`, que o front não lê). Quem entra em cada copa é decidido no banco; regras em `../REGRAS.md` seções 3 e 4.
- Página da copa (`components/AbaCopas.jsx`): a Nacional usa `?liga=id` (padrão = a do clube do usuário); as continentais ignoram. Temporada sem copas volta para a grade.
- Mata-mata (`components/ChaveamentoCopa.jsx`): sempre lista de confrontos por etapa, sem árvore (não usa `arvore_ok`). `copa_chaveamento` devolve UM confronto por linha já com agregado, exibido só com as duas pernas jogadas; as pernas vêm de `partidas`; `penaltis` é booleano e o classificado vem em `vencedor_id`. Artilharia: `artilharia_copa`.
- Continentais: abas Tabela e Jogos, iguais às das séries (`?sub=liga|jogos`, `components/FaseDeLiga.jsx` com `parte`: `ranking_continental(p_copa)` + jogos `etapa='grupos'` rodadas 1–8; 1–8 verde, 9–24 amarelo, 25–36 vermelho) e Mata-mata (etapas playoff/r16/qf/sf/final; com `etapa_atual='grupos'` mostra "Começa após a fase de liga").
- Sigla da superliga ao lado do clube nas telas de copa e nos jogos de copa: `components/SiglaSuperliga.jsx` (mapa carregado uma vez em `OrigensContext`).
- Jogos de copa têm `fase='copa'`, nivel/grupo nulos (não entram na `classificacao`) e aparecem em "Meus jogos", próximos jogos e resultados com rótulo "Copa Britânica · Oitavas · Ida" (`comRotuloDeCopa` em `lib/copas.js`). Página do clube: Competições (liga + copas em `copa_clubes`) e Próximos jogos com filtro por competição.
- Copas v1 com grupos seguem em `Copa.jsx`/`Chaveamento.jsx`.
- Pausas do calendário (Data FIFA, férias): `calendario_pausas_temporada(p_temp)` (`buscarPausas` em `lib/partidas.js`); `components/AvisoPausa.jsx` aparece em `PartidasPorDia` entre dois dias de jogo (Liga > Jogos e Fase de liga).

## Contrato por temporada
- `contratar_agente_livre`, `fazer_proposta`, `pagar_multa` e `renovar_contrato` recebem `p_temporadas` (1 a 5; 1 = até o fim da temporada atual), não mais `p_dias`. Fim do contrato = 31/12 do ano (ano da data da liga + n − 1). `propor_emprestimo` continua em `p_dias`.
- Front: `components/SeletorTemporadas.jsx` (rótulos "Temporada 2028 (até 31/12/2028)", padrão 2 = `TEMPORADAS_PADRAO`; na renovação, opções com fim <= `contrato_fim` ficam desabilitadas). Cálculo só para exibir em `lib/formato.js` (`opcoesTemporada`, `temporadaInicial`, `textoContrato` = "termina em 31/12/2028 (Temporada 2028)"). Sem validação de dias.
- `fim_contrato` (date) vem em `transferencias`, `negociacoes_liga` e `contratacoes_liga`; é exibido por `textoFimContrato` (`lib/formato.js`: "contrato até 31/12/2028 (Temporada 2028)", nada se nulo) em `CartaoProposta`, `Negociacoes` e `Contratacoes`. `duracao_dias` não é mais exibido.

## Convites (jogadores humanos)
- Admin > Convites (`pages/admin/Convites.jsx`), fluxo "cadastrar primeiro, convidar depois": o formulário chama a Edge Function `criar-jogador` (`{nome, apelido, whatsapp}` → `{ok, perfil_id}` ou `{erro}`; conta com senha aleatória e carteira). A lista "aguardando ativação" vem de `admin_jogadores_pendentes()` (já filtra quem definiu senha) e cada linha tem: Gerar convite (`admin_gerar_convite_jogador(p_perfil)`, abre `wa.me` e mostra botão "Abrir WhatsApp"), Reenviar/Copiar link (token da própria lista), Novo convite (confirma) e Cancelar convite (`admin_cancelar_convite`). `admin_listar_convites` só alimenta o histórico de aceitos (colapsado). Utilitários em `lib/convites.js` (máscara, 55, e-mail sintético `<55+dígitos>@jogador.futph.app`, `mensagemDaFuncao`).
- Rota pública `/convite/:token` (`pages/Convite.jsx`, fora do guard): `convite_info` (anon), senha mín. 8 com mostrar/ocultar, Edge Function `aceitar-convite` (`{token, senha}` → `{ok, email}` ou `{erro}`), depois `signInWithPassword` e vai para `/`.
- Login: abas E-mail / WhatsApp; WhatsApp vira o e-mail sintético. Não há recuperação de senha para contas de WhatsApp (nota na tela: pedir novo convite).
- Jogador novo sem clube: telas mostram `SemClube` -> `/escolher-clube` (`clubes_a_venda`, `comprar_clube`). Entrada de rake: Admin > Rake > Entrada (`admin_rake_entrada`) escolhe o usuário em `admin_listar_usuarios`, que lista todos os `perfis` (inclui convidados).

## Origem do clube
A origem do clube é o PAÍS (Espanha, Inglaterra, Alemanha...), nunca o nome da liga real (Premier League, La Liga...). No banco `ligas_reais.nome` já guarda o país; qualquer campo `liga`, `liga_origem`, `liga_destino` vindo das RPCs é, na prática, o país. Na UI chame de "país" ou "origem", não de "liga". Origem é só rótulo, nunca filtro (exceto onde o PH pedir: Contratações e Escolher clube). No app, a divisão é "Série A", "Série B" ou "Série C" dentro de uma superliga (superliga não é o país do clube).

## Bandeiras e nacionalidade
- Bandeiras SVG com `flag-icons` (classe `fi fi-{cod}`, CSS importado em `main.jsx`). Nunca emoji de bandeira (Windows não renderiza).
- `contexts/OrigensContext.jsx` (provider dentro do `Layout`, depois do login) carrega UMA vez as RPCs `mapa_origem_clubes()` (clube_id, codigo, pais) e `mapa_nacionalidades()` (jogador_id, codigo, pais), em blocos (`buscarEmBlocos`, pois passam de 1000 linhas), e guarda em memória. Hook `useOrigens` em `contexts/origens.js`.
- Todo nome de jogador exibido leva `<BandeiraJogador id />` ao lado (inclui gols da partida, escalação, trocas e campeões).
- Banco e desgaste: `AtuacoesDaPartida` (RPC `partida_atuacoes(p_partida)`, dentro de `GolsDaPartida`, só carrega ao abrir), `ParticipacaoJogador` (ficha, RPC `jogador_participacao(p_jogador)`), `hooks/useEnergiaElenco.js` (RPC `energia_elenco(p_clube)`: energia, jogos, titular, minutos) e `Energia` (barrinha; `JogadorCard` aceita `energia`). Jogo sem registro mostra um aviso.
- Tela Jogadores (`/jogadores`, `BuscaJogador.jsx`): abre nos de maior nota, filtros na URL, RPC `listar_jogadores` (filtra e ordena no banco, `total` em cada linha, até 600). Sem nome digitado mostra só quem está em clube da liga; com nome acha também base e fora do jogo. Listas de filtro: `components/ui/Filtro.jsx`.
- Tela Base (`/base`, `pages/Base.jsx`): todos os jogadores da base da liga (RPC `base_liga()`, sem parâmetros, lida em blocos), filtros no front e guardados na URL. Só leitura; subir e dispensar ficam em Meu Clube.
- Categoria de base: `components/BaseClube.jsx` (em Clube, só leitura; em Meu Clube com `podeGerir`). RPCs `base_clube(p_clube)`, `subir_da_base(p_jogador)` e `descartar_da_base(p_jogador)` (só o dono). Busca devolve `situacao = 'base'` e `historico_jogador` a chave `base`.
- Idade do jogador: vem pronta do banco no campo `idade` (`elenco_atual`, `agentes_livres`, `buscar_jogadores`, `historico_jogador`, `estrutura_elenco`), calculada de `jogadores.data_nascimento` pela data da liga. Não ler `jogadores.idade` direto (vazia). O `JogadorCard` já mostra.
- `components/Bandeira.jsx`: `<Bandeira codigo pais />`, `<BandeiraClube id />`, `<BandeiraJogador id />` (cruzam pelo id; sem código não mostram nada). Usadas ao lado do nome de clube e de jogador em listas, cartões, fichas e cabeçalhos.
- Escudos: `components/Escudo.jsx` (`<Escudo id />`; `className` troca o tamanho, padrão 1.35em). `BandeiraClube` já mostra escudo + bandeira: não pôr os dois juntos. Endereços vêm da RPC `mapa_escudos()` (clube_id, url), carregada no `OrigensContext` (`escudos`, `atualizarEscudos`). `clubes.escudo_proprio` (colocado pelo admin) vale no lugar de `clubes.escudo_url` (link padrão). Imagem que falha tenta um segundo site e depois some.
- Admin > Escudos (`pages/admin/Escudos.jsx`): envia imagem (reduzida para 256 px, bucket público `escudos`) ou cola link https; grava com `admin_definir_escudo(p_clube, p_url)`, nulo volta ao padrão.
- Admin > Nacionalidades (`pages/admin/Nacionalidades.jsx`): jogadores sem país via `admin_jogadores_sem_pais(p_busca, p_limite)`, países da tabela `nacoes` (en, pt, cod), grava com `admin_definir_nacionalidade(p_jogador, p_codigo)`. O mapa de bandeiras só reflete a mudança depois de recarregar o app.

## Campo de escalação
- `components/CampoEscalacao.jsx` (`clubeId`, `fora`, `versao`): campo vertical 100x130, formação em texto, 11 marcadores (círculo com número da camisa nas cores do setor, sobrenome, nota) e faixa de reservas. Toque abre `FolhaInferior` com `Atributos`. Menos de 11 titulares: "Escalação não definida".
- Dados (`lib/escalacao.js`): `escalacoes`, `escalacao_jogadores`, `elenco_atual` (leitura liberada a logados). Posição em `lib/formacoes.js`: `FORMACOES` (4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3, 4-1-4-1, 5-3-2, 5-4-1, 4-3-2-1, 4-5-1); outra formação cuja soma feche 10 é usada pelo texto, senão agrupa por setor. Jogadores entram nas linhas por profundidade da `posicao_slot` e se ordenam esquerda/centro/direita.
- Toque no jogador do campo: `ResumoJogador` (qualidades, contrato, temporada, carreira, títulos, transferências) numa `FolhaInferior` com `centro` e `larga`. RPCs `historico_jogador`, `jogador_participacao`, `carreira_jogador(p_jogador)` (temporadas, títulos, cartões, evolução; título só conta para quem entrou em campo pelo campeão naquela competição). `FolhaInferior` fica no centro no computador; no celular sobe de baixo, salvo com `centro`.
- Fora de posição: tabela `pen_tabela` (slot, pos, p) diz quantos pontos o jogador perde em cada lugar; é a mesma do simulador. O campo mostra a nota já descontada com ▼. Nome por extenso das posições: `nomeDaPosicao` em `lib/posicao.js`.
- Camisa: `numeroCamisa(elenco)` em `lib/camisa.js` -> Map jogador_id → número. GERADO POR CONVENÇÃO, não é o número oficial do FC27; calculado com o elenco todo, por nota e id, sem repetir. Para usar número real do banco, trocar só essa função. `JogadorCard` aceita `numero`.
- Usado em Liga > Meu Time, Meu Clube e página do Clube (inclui clubes-máquina). Em Meu Clube e Clube fica no topo: ao lado do cabeçalho no computador, logo abaixo dele no celular. O componente já traz o título "Escalação" e as reservas abrem no toque.
- Barras de abas (`Tabs`, `SeletorSuperliga`) usam `mostrarNaBarra` (`lib/rolagem.js`) para trazer a aba ativa; não usar `scrollIntoView` ali, que rola a página inteira.

## Posição do jogador
- Sempre use `components/PosBadge.jsx` (`<PosBadge pos={...} />`), nunca a sigla em texto puro. Cores por setor em `lib/posicao.js` (`corPosicao`): GK dourado, defesa (CB LB RB LWB RWB SW) azul, meio (CDM CM CAM LM RM DM AM) verde, ataque (ST CF SS LW RW) vermelho; código desconhecido = cinza. Caixa com min-w 34px, 11px negrito.

## Regras de UI
- Mobile primeiro. Desktop com navegação lateral, mobile com barra inferior.
- Erros do banco vêm em português: mostre a mensagem num toast.
- Confirmação: `await confirmar('Pergunta? Explicação.', { perigo, ok })` de `lib/confirmar.js` (janela em `components/Confirmacao.jsx`, montada em `main.jsx`). Nunca `window.confirm`/`alert`.
- Propostas NÃO é mais aba do menu: vive em Mercado > Negociações > Em curso (chips Liga toda, Recebidas, Enviadas; SEMPRE abre em Liga toda, e Liga toda tem filtro Todas / Agentes livres / Jogadores de clubes com contador, param `tipo` na URL; agente livre = origem nula ou disputa de clube-máquina). O item Mercado (sidebar e barra mobile) mostra selo com as propostas recebidas pendentes (PendenciasContext, atualiza a cada 1 min). A rota /propostas redireciona para /mercado?aba=negociacoes&sub=em_curso&vis=recebidas. Componente: components/PropostasClube.jsx. Não existe contraproposta entre clubes.
- Mercado > Elencos filtra por superliga + série; o select de clubes lista só os do filtro, e trocar superliga ou série zera o clube. País só como texto.
- Disputa (`em_disputa`): em Negociações > Liga toda a proposta mostra o selo "Em disputa" e o botão "Entrar na disputa", que abre `FichaDaDisputa` (mesma ficha de proposta do Mercado). Texto: `textoAgenteLivre` em `lib/formato.js`.
- Não remova abas existentes sem pedido explícito (Liga mantém Meu Time e Notícias).
- Datas da liga em dd/mm/aa. Valores em ₵ com separador de milhar.

## Banco: como funciona (resumo)
- Tempo da liga: `liga_tempo()` (jsonb `data_liga, horas_por_dia, congelado, proximo_dia_em`), `admin_tempo_congelar(p_congelar)`, `admin_tempo_definir(p_horas)`; o cron `rotina_liga` avança 1 dia a cada `horas_por_dia` horas reais quando NÃO está congelado (padrão: 1 h; começa congelado). Admin > Tempo (`pages/admin/Tempo.jsx`) controla isso e traz o avanço manual (`AdiantarJogos`). Avanço manual (`liga_relogio.data_atual`): `admin_avancar_dias` → `_avancar_interno` (cobra salários, simula partidas, gere temporada, resolve agentes livres, contratações e trocas das máquinas).
- Notícias (`/`): RPC `feed_noticias(p_limite=200)` (item_tipo partida/transferencia/emprestimo/noticia; clube_a = mandante ou comprador, clube_b = visitante ou vendedor), agrupada por dia da liga (dd/mm/aaaa). Partida mostra no topo a etiqueta colorida da `competicao` (a RPC manda "Série A"; a tela acrescenta a superliga com `nomeDaCompeticao`: "Britânica · Série A"; copas já vêm com nome próprio, como "Copa Britânica"; nula = só o `detalhe`, que já traz fase e rodada) e abre os gols via `GolsDaPartida`; proposta mostra selo de status e origem (máquina/humano). Nomes e bandeiras pelo mesmo `buscarClubes`/`BandeiraClube` do resto do app. No celular o item fica no CENTRO da barra (`centro` em `lib/navegacao.js`, `ordemDaBarra`); no desktop é o primeiro. A lista rola sozinha (~25 px/s, `hooks/useAutoRolagem.js`, rAF + `scrollTop`, contêiner de altura fixa): pausa com toque/roda/teclado/hover/card aberto e volta após 5 s; no fim espera 3 s e sobe suavemente; botão fixo Rolando/Parado guarda a escolha em localStorage (`noticias-rolagem-automatica`); com `prefers-reduced-motion` começa desligada. A aba Liga > Notícias (tabela `noticias`) continua existindo.
- Notícias > Principais (`components/DestaquesNoticias.jsx`): RPC `noticias_destaque(p_limite)` escolhe no banco os destaques dos últimos 10 dias (final, semifinal, decisão do acesso, jogo entre os 12 elencos mais caros, goleada de 5+, zebra, contratação a partir de 30 mi, proposta a partir de 50 mi), com `motivo` e `peso`. Celular: carrossel em cima; computador: coluna à direita. A lista embaixo tem filtros Tudo / Jogos / Mercado / Meu clube.
- Reiniciar temporada (Admin > Tempo > Zona de perigo, `pages/admin/ReiniciarTemporada.jsx`): `admin_reiniciar_temporada(p_confirmar)`, só aceita o texto `REINICIAR`; devolve jsonb `ok, jogos_disputados, jogadores, temporada, relogio, congelado`. Volta ao retrato de 01/01/2027 (schema `backup_inicio_t1`), mantendo contas, donos e carteiras. Depois do sucesso o front chama `recarregarTudo()` do `useLiga()` (limpa cache e sobe `versao`, mesmo com a data igual).
- Novo dia em tempo real: `LigaContext` assina o Realtime de `liga_relogio` (UPDATE, debounce 500 ms) e confere `data_liga` ao voltar para o app/internet e a cada 5 min (reserva). Quando a data muda: `limparCache()`, toast "Novo dia: dd/mm/aaaa" e `versao` +1 em `useLiga()`. `useConsulta` e `PendenciasContext` se recarregam quando `versao` muda (nunca na montagem), então toda tela com `useConsulta` atualiza sozinha.
- Nomes dos clubes (Admin > Nomes, `pages/admin/NomesClubes.jsx`): `nomes_reais_ativo()` (boolean) e `admin_nomes_reais(p_ativo)` (jsonb `nomes_reais, clubes_trocados`). A RPC troca `clubes.nome` no banco para TODOS os usuários; o front só liga/desliga e recarrega a página. Uso só para orientação em testes.
- Cron `rotina-liga` a cada 5 min (tempo REAL): fecha propostas vencidas e faz as máquinas responderem (5 a 10 min).
- Prazos de proposta entre clubes correm em tempo real (3 dias reais). Janela de decisão em dias da LIGA, SORTEADA por jogador entre 1 e 30 (parâmetros `agente_livre_janela_min/max`, coluna `transferencias.decide_em`, trigger `decide_em_agente_livre`). Vale para agente livre E para jogadores de clubes MÁQUINA (exceto multa rescisória, que é imediata). A tela NUNCA mostra o prazo sorteado, só 'há N dias' e 'em até 30 dias'. Use a coluna `em_disputa` de `negociacoes_liga` para saber se a negociação tem janela.
- Agente livre: a proposta fica pendente (clube_origem_id nulo), as máquinas também propõem, e ao fim da janela o jogador escolhe a melhor oferta (salário vs mínimo + atratividade do clube). Salário e luvas acima do mínimo pesam na escolha; só o vencedor paga as luvas ofertadas (coluna `transferencias.luvas_oferta`).
- Transferências entre clubes máquina e propostas humanas por jogador de máquina ficam PENDENTES (não executam na hora). Todas as ofertas pelo mesmo jogador entram na mesma decisão; ao vencer o prazo, `resolver_ofertas_maquina()` escolhe a melhor (valor + 12× salário) que atinja o preço mínimo do vendedor, as outras viram recusadas. Cada máquina compradora tem no máx. 3 ofertas pendentes. Se o mercado estiver fechado no vencimento, a decisão espera. Propostas por jogador de clube HUMANO continuam com resposta manual do dono.
- Compra de clube: direta, `clubes_a_venda()` e `comprar_clube(p_clube)`. Preço = valor do elenco + caixa. O que sobra na carteira vira caixa do clube. Leilão de clube foi removido.
- Rake e Eurofic (₵): a carteira tem `rake_saldo` e `saldo` (₵). Tela Carteira (`components/CambioRake.jsx`): `rake_minha_conta()` (rake_saldo, saldo_cr, travado_cr, liberado_cr, cotacao, taxa_compra_pct, taxa_saida_pct, trava_dias, max_saida_cr), `rake_comprar_eurofic(p_rake)`, `rake_vender_eurofic(p_cr)`, `rake_minhas_operacoes` (rótulos por tipo compra/saida). Prévias só informativas (`lib/rake.js`, rake com até 4 casas); o valor real vem da RPC. Quem tem clube: `components/ClubeCarteira.jsx` (`aporte_clube`, `vender_clube_maquina` (antes, `estimar_venda_clube()` mostra preço, valor do elenco, caixa, caixa após a venda e `liberado`/`liberado_em`; botão desabilitado se não liberado), `propor_venda_clube`; compradores = `perfis` sem `clubes.dono_id`); `components/VendasClube.jsx` (`minhas_vendas_clube`, `responder_venda_clube`, `cancelar_venda_clube`), visível também para quem não tem clube. Hook `hooks/useRpc.js` mostra o erro da RPC no formulário. Admin > Usuários (`pages/admin/Usuarios.jsx`): mostra rake e ₵ de cada jogador; ações Adicionar rake (`admin_rake_deposito`) e Retirar rake (`admin_rake_saque`), com motivo e erro do banco na tela, mais Atribuir/Liberar clube. O admin NÃO cria ₵ direto: `admin_ajustar_carteira` e `admin_definir_carteira` saíram da interface. Admin > Rake: Movimentos com rótulos Depósito/Saque (rake do saque vem negativo); Depósito (`admin_rake_deposito`), Saque (`admin_rake_saque`), Correção, Entrada direta em Eurofic (legado, `admin_rake_entrada`), Cotação (`admin_rake_definir_cotacao`) e saldo em rake por jogador (`carteiras.rake_saldo`, admin lê). Painel: `rake_painel()`. `rake_minha_carteira` e o gráfico de cotação de 30 dias saíram da tela do jogador.
- Copas: `copa_chaveamento(p_copa)` (Nacional e continentais). Artilharia: view `artilharia_copa`. Continentais: `ranking_continental(p_copa)` (pos, clube_id, pote, jogos, vitorias, empates, derrotas, gols_pro, gols_contra, saldo, pontos); `copa_clubes.grupo` = pote (1–4); `copas.etapa_atual='grupos'` durante a fase de liga e `copas.etapas` não a inclui. Pausas: tabela `calendario_pausas`, RPC `calendario_pausas_temporada(p_temp)` (inicio, fim, nome, tipo fifa/ferias).
- Mercado/Negociações: `negociacoes_liga(p_grupo, p_clube, p_limite)`; contratações: `contratacoes_liga`; busca: `listar_jogadores`, `historico_jogador`.
- Status: `partidas.status` ∈ agendada, simulada, wo, cancelada. `transferencias.status` ∈ pendente, aceita, recusada, cancelada, expirada.

## Regras do banco (para o Claude do chat)
- Todo `create or replace function` reafirma `security definer set search_path=public`, e depois `revoke ... from public, anon; grant ... to authenticated` (o replace zera isso).
- Não há função de reset: resets são SQL avulso (restaurar contratos iniciais, relógio em 2026-08-08, parâmetros, saldos).
- Valor do jogador: `valor_jogador` = `valor_nota(nota)` × fator da idade (tabela `curva_idade`); `piso_salarial` segue a mesma referência.
- Simulação: com `motor_banco`=1, `simular_partida` chama `_simular_com_banco` (0–60 e 60–90 min, 3 a 5 trocas) e `montar_escalacao` chama `_montar_escalacao_v2` (formação pelo elenco e rodízio, só escalação automática). Com 0, volta ao motor antigo.
- ATENÇÃO: `admin_avancar_dias` (botão do Admin) e `_avancar_interno` são duas cópias do ciclo diário. Qualquer passo novo do dia tem que entrar nas DUAS (hoje elas chamam resolver_agentes_livres e resolver_ofertas_maquina).
- Teste destrutivo sempre dentro de `do $$ ... raise exception ... $$` (rollback).

## Como pedir trabalho (formato)
Cada pedido ao Claude Code deve ter: objetivo em 1 linha, RPCs/telas envolvidas, comportamento esperado em lista numerada, e o fecho "rode build e lint, reporte os arquivos alterados, não faça commit".

## Pendências conhecidas
- Compra direta de clube (tela EscolherClube): conferir se falta algo.
- Ajustes da tela Contratações (data dd/mm/aa, selects curtos, desempate).
- Remover as funções `reiki_*` do banco depois do deploy do Rake.
- PWA, só depois de existir logomarca.
