# CLAUDE.md — Liga FutPH

Liga contínua de futebol fictícia entre ~12 amigos. 256 clubes reais, jogadores do EA FC, moeda "₵", Elo, partidas simuladas, contratos, transferências, empréstimos e clubes-máquina (CPU).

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
- Páginas principais: Meu Clube, Liga (Divisões, Copas, Meu Time, Notícias), Mercado (Negociações com Em curso > Liga toda/Recebidas/Enviadas, Concluídas, Recusadas; Agentes livres; Elencos), Clubes, Jogadores, Carteira, Admin (Usuários, Clubes, Rake, Nacionalidades, Parâmetros).
- Peças relevantes: BuscaJogador, Chaveamento, Artilharia, Negociacoes, CartaoProposta, `hooks/useAcoesProposta.js`, EscolherClube, admin/Rake, admin/Nacionalidades, CarteiraRake, CotacaoRake, Bandeira, FichaDaDisputa.
- `components/GraficoLinha.jsx`: gráfico SVG sem biblioteca (Carteira 30 dias, Admin Rake 90 dias). Mede a largura real do contêiner (ResizeObserver) e desenha em px: texto fixo em 12px, margem esquerda calculada pelo maior rótulo, eixo Y compacto ("10 mi"), tooltip com valor completo em ₵.

## Origem do clube
A origem do clube é o PAÍS (Espanha, Inglaterra, Alemanha...), nunca o nome da liga real (Premier League, La Liga...). No banco `ligas_reais.nome` já guarda o país; qualquer campo `liga`, `liga_origem`, `liga_destino` vindo das RPCs é, na prática, o país. Na UI chame de "país" ou "origem", não de "liga". Origem é só rótulo, nunca filtro (exceto onde o PH pedir: Contratações e Escolher clube). "Liga" no app significa as ligas do jogo (Liga Imperial, Meridiana, Aurora...).

## Bandeiras e nacionalidade
- Bandeiras SVG com `flag-icons` (classe `fi fi-{cod}`, CSS importado em `main.jsx`). Nunca emoji de bandeira (Windows não renderiza).
- `contexts/OrigensContext.jsx` (provider dentro do `Layout`, depois do login) carrega UMA vez as RPCs `mapa_origem_clubes()` (clube_id, codigo, pais) e `mapa_nacionalidades()` (jogador_id, codigo, pais), em blocos (`buscarEmBlocos`, pois passam de 1000 linhas), e guarda em memória. Hook `useOrigens` em `contexts/origens.js`.
- `components/Bandeira.jsx`: `<Bandeira codigo pais />`, `<BandeiraClube id />`, `<BandeiraJogador id />` (cruzam pelo id; sem código não mostram nada). Usadas ao lado do nome de clube e de jogador em listas, cartões, fichas e cabeçalhos.
- Admin > Nacionalidades (`pages/admin/Nacionalidades.jsx`): jogadores sem país via `admin_jogadores_sem_pais(p_busca, p_limite)`, países da tabela `nacoes` (en, pt, cod), grava com `admin_definir_nacionalidade(p_jogador, p_codigo)`. O mapa de bandeiras só reflete a mudança depois de recarregar o app.

## Regras de UI
- Mobile primeiro. Desktop com navegação lateral, mobile com barra inferior.
- Erros do banco vêm em português: mostre a mensagem num toast.
- Propostas NÃO é mais aba do menu: vive em Mercado > Negociações > Em curso (chips Liga toda, Recebidas, Enviadas; SEMPRE abre em Liga toda, e Liga toda tem filtro Todas / Agentes livres / Jogadores de clubes com contador, param `tipo` na URL; agente livre = origem nula ou disputa de clube-máquina). O item Mercado (sidebar e barra mobile) mostra selo com as propostas recebidas pendentes (PendenciasContext, atualiza a cada 1 min). A rota /propostas redireciona para /mercado?aba=negociacoes&sub=em_curso&vis=recebidas. Componente: components/PropostasClube.jsx. Não existe contraproposta entre clubes.
- Mercado > Elencos filtra por DIVISÃO do jogo (select "Todas as divisões", pelo nível; divisão com um grupo só mostra o nome da liga, D3 a D5 mostram "Nª divisão") e o select de clubes lista só os da divisão; trocar a divisão zera o clube. País só como texto.
- Disputa (`em_disputa`): em Negociações > Liga toda a proposta mostra o selo "Em disputa" e o botão "Entrar na disputa", que abre `FichaDaDisputa` (mesma ficha de proposta do Mercado). Texto: `textoAgenteLivre` em `lib/formato.js`.
- Não remova abas existentes sem pedido explícito (Liga mantém Meu Time e Notícias).
- Datas da liga em dd/mm/aa. Valores em ₵ com separador de milhar.

## Banco: como funciona (resumo)
- Relógio MANUAL da liga (`liga_relogio.data_atual`), avançado pelo Admin: `admin_avancar_dias` → `_avancar_interno` (cobra salários, simula partidas, gere temporada, resolve agentes livres, contratações e trocas das máquinas).
- Cron `rotina-liga` a cada 5 min (tempo REAL): fecha propostas vencidas e faz as máquinas responderem (5 a 10 min).
- Prazos de proposta entre clubes correm em tempo real (3 dias reais). Janela de decisão em dias da LIGA, SORTEADA por jogador entre 1 e 30 (parâmetros `agente_livre_janela_min/max`, coluna `transferencias.decide_em`, trigger `decide_em_agente_livre`). Vale para agente livre E para jogadores de clubes MÁQUINA (exceto multa rescisória, que é imediata). A tela NUNCA mostra o prazo sorteado, só 'há N dias' e 'em até 30 dias'. Use a coluna `em_disputa` de `negociacoes_liga` para saber se a negociação tem janela.
- Agente livre: a proposta fica pendente (clube_origem_id nulo), as máquinas também propõem, e ao fim da janela o jogador escolhe a melhor oferta (salário vs mínimo + atratividade do clube). Salário e luvas acima do mínimo pesam na escolha; só o vencedor paga as luvas ofertadas (coluna `transferencias.luvas_oferta`).
- Transferências entre clubes máquina e propostas humanas por jogador de máquina ficam PENDENTES (não executam na hora). Todas as ofertas pelo mesmo jogador entram na mesma decisão; ao vencer o prazo, `resolver_ofertas_maquina()` escolhe a melhor (valor + 12× salário) que atinja o preço mínimo do vendedor, as outras viram recusadas. Cada máquina compradora tem no máx. 3 ofertas pendentes. Se o mercado estiver fechado no vencimento, a decisão espera. Propostas por jogador de clube HUMANO continuam com resposta manual do dono.
- Compra de clube: direta, `clubes_a_venda()` e `comprar_clube(p_clube)`. Preço = valor do elenco + caixa. O que sobra na carteira vira caixa do clube. Leilão de clube foi removido.
- Rake: carteira em ₵ (`carteiras.saldo`). Rake entra como crédito pela cotação do dia (100 Rake = 1 bi ₵ na cotação base). Admin: `admin_rake_entrada`, `admin_rake_correcao`, `admin_rake_definir_cotacao`. Painel: `rake_painel()`, `rake_minha_carteira()`.
- Copas: Copa Aberta (256 clubes, mata-mata) e Solstício/Equinócio/Alvorada (grupos + mata-mata). Chaveamento: `copa_chaveamento(p_copa)`. Artilharia: view `artilharia_copa`.
- Mercado/Negociações: `negociacoes_liga(p_grupo, p_clube, p_limite)`; contratações: `contratacoes_liga`; busca: `buscar_jogadores`, `historico_jogador`.
- Status: `partidas.status` ∈ agendada, simulada, wo, cancelada. `transferencias.status` ∈ pendente, aceita, recusada, cancelada, expirada.

## Regras do banco (para o Claude do chat)
- Todo `create or replace function` reafirma `security definer set search_path=public`, e depois `revoke ... from public, anon; grant ... to authenticated` (o replace zera isso).
- Não há função de reset: resets são SQL avulso (restaurar contratos iniciais, relógio em 2026-08-08, parâmetros, saldos).
- Valor do jogador: `round(3334000*power(1.2336, nota-70), -3)`.
- ATENÇÃO: `admin_avancar_dias` (botão do Admin) e `_avancar_interno` são duas cópias do ciclo diário. Qualquer passo novo do dia tem que entrar nas DUAS (hoje elas chamam resolver_agentes_livres e resolver_ofertas_maquina).
- Teste destrutivo sempre dentro de `do $$ ... raise exception ... $$` (rollback).

## Como pedir trabalho (formato)
Cada pedido ao Claude Code deve ter: objetivo em 1 linha, RPCs/telas envolvidas, comportamento esperado em lista numerada, e o fecho "rode build e lint, reporte os arquivos alterados, não faça commit".

## Pendências conhecidas
- Compra direta de clube (tela EscolherClube): conferir se falta algo.
- Escudos gerados (campo `clubes.escudo_url`).
- Ajustes da tela Contratações (data dd/mm/aa, selects curtos, desempate).
- Fase 2 das Divisões (chips, zonas, rodadas).
- Remover as funções `reiki_*` do banco depois do deploy do Rake.
- PWA, só depois de existir logomarca.
