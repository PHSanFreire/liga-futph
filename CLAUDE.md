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
- Páginas principais: Meu Clube, Liga (Divisões, Copas, Meu Time, Notícias), Mercado (Negociações com Em curso > Recebidas/Enviadas/Liga toda, Concluídas, Recusadas; Agentes livres; Elencos), Clubes, Jogadores, Carteira, Admin.
- Peças relevantes: BuscaJogador, Chaveamento, Artilharia, Negociacoes, CartaoProposta, `hooks/useAcoesProposta.js`, EscolherClube, admin/Rake, GraficoLinha, CarteiraRake, CotacaoRake.

## Origem do clube
A origem do clube é o PAÍS (Espanha, Inglaterra, Alemanha...), nunca o nome da liga real (Premier League, La Liga...). No banco `ligas_reais.nome` já guarda o país; qualquer campo `liga`, `liga_origem`, `liga_destino` vindo das RPCs é, na prática, o país. Na UI chame de "país" ou "origem", não de "liga". Origem é só rótulo, nunca filtro (exceto onde o PH pedir). "Liga" no app significa as ligas do jogo (Liga Imperial, Meridiana, Aurora...).

## Regras de UI
- Mobile primeiro. Desktop com navegação lateral, mobile com barra inferior.
- Erros do banco vêm em português: mostre a mensagem num toast.
- Propostas NÃO é mais aba do menu: vive em Mercado > Negociações > Em curso (chips Recebidas, Enviadas, Liga toda; abre em Recebidas se houver pendente). O item Mercado (sidebar e barra mobile) mostra selo com as propostas recebidas pendentes (PendenciasContext, atualiza a cada 1 min). A rota /propostas redireciona para /mercado?aba=negociacoes&sub=em_curso&vis=recebidas. Componente: components/PropostasClube.jsx. Não existe contraproposta entre clubes.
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
- Aplicar o prompt de tela do agente livre em disputa ("em disputa, decide em dd/mm/aa") e de compra direta (se faltar).
- Escudos gerados (campo `clubes.escudo_url`).
- Ajustes da tela Contratações (data dd/mm/aa, selects curtos, desempate).
- Fase 2 das Divisões (chips, zonas, rodadas).
- Remover as funções `reiki_*` do banco depois do deploy do Rake.
- PWA, só depois de existir logomarca.
