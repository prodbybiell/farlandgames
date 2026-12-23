# Roadmap

## Tradução integral
- [ ] Inventariar textos fixos visíveis e mensagens de interface fora do sistema de idiomas
- [ ] Ligar todos os ecrãs, painéis e controlos às chaves de tradução, sem alterar regras nem conteúdo dos utilizadores
- [ ] Completar os dicionários de inglês, português, espanhol, francês, alemão, italiano, japonês e russo
- [ ] Testar troca de idioma, persistência, interpolação e ausência de traduções em falta
- [ ] Verificar páginas públicas, conta e Admin no navegador em vários idiomas

## Segurança selecionada
- [x] Validar histórico da IA sem aceitar mensagens do cliente como respostas autenticadas; testes passaram
- [x] Retirar links partilháveis dos fundos restritos; testes de imagens locais, saída e negação anónima passaram
- [x] Restringir detalhes de atribuição dos verificados, mantendo selos públicos; regras e acesso anónimo verificados
- [ ] Autoatribuições administrativas, preços/recompensas e privacidade do histórico/inventário — aguarda confirmação das mudanças de comportamento
- [ ] Leituras públicas intencionais (saldos, perfis, estilos de cargo, festas, fundos publicados e avatares) — aguarda aprovação dos falsos positivos críticos

- [ ] Pesquisa de jogos, botão Adicionar jogo e links embed no Admin
- [ ] Recuperação de palavra-passe com envio de email e definição de nova senha
- [ ] Banners exclusivos no painel e seletor; várias cópias por inventário e nas trocas
- [ ] Link /html/nome-do-jogo em tela inteira, nome editável apenas por Owners
- [ ] Compatibilidade por jogo (celular, PC, PlayStation, iPad e outros)
- [ ] Testes e verificação no navegador
- [ ] Concluir janela compacta de login nos jogos HTML compatíveis
- [ ] Bloquear jogos incompatíveis antes de carregar
- [ ] Saldos públicos e rankings até 100 (regional aguarda escolha)
- [ ] Bots identificados (aguarda escolha)
- [ ] Tempo de jogo persistido por jogo no perfil
- [ ] Playing variável, visitas acumuladas
- [ ] Título configurável com emoji
- [ ] Autenticação de duas etapas
- [ ] PWA instalável com ícones oficiais e botão Instalar App
- [ ] Navegação inferior móvel/app e splash de abertura
- [ ] Cartões quadrados na app, mantendo funções e fundo dinâmico
- [ ] Splash com mascote ao clicar em Play, com fade-out
- [ ] Trailer sem som e em loop no hover dos cartões da Home
- [ ] Seletor quadrado/retangular ao lado da pesquisa, persistido localmente
- [ ] Janela cheia na mesma página, scroll bloqueado, ESC e pílula arrastável na esquerda

## Pedido atual
- [x] Rankings numa aba própria, mundial/regional e por dia/semana/mês
- [x] Anúncios abaixo de cada categoria/secção; mais dez categorias
- [x] Botão de jogo aleatório
- [x] Roleta diária, giros extra de 25 FC e prémios/chances da Festa no Admin
- [x] VIP 6000 FC e Premium 3000 FC, compra única, recompensas mensais e cancelamento
- [x] Farpass mensal por tarefas, duas faixas e configuração de recompensas no Admin
- [x] Convites por nova conta confirmada; jogo aleatório +1000 FC, sem duplicação
- [x] Selos PREMIUM com diamante e VIP com coroa ao lado do cargo
- [ ] Publicar prémios da roleta — aguarda escolha de banners/jogos no Admin e total de pesos 100
- [ ] Publicar recompensas mensais do Farpass — aguarda conteúdo definido no Admin

## Página dos jogos e categorias (19 dez)
- [ ] Cadastro: orientação, até 10 categorias, motor obrigatório, upload de pasta, informações do jogo — base de dados pronta, falta o formulário no Admin
- [ ] Página do jogo: About, Game info, How to Play, Controls, Pro Tips, You might like it
- [ ] Cartões: sem visitas/playing (playing só em Popular), likes compactos (1K, 1.2K)
- [ ] Links /en/g e /br/g conforme idioma do dispositivo (home e jogos; pergunta ficou sem resposta)
- [ ] Categorias sem ícones, mais 200 e com pesquisa — lista criada (src/lib/category-list.ts), falta ligá-la ao site
- [ ] Pesquisar não salta para o topo; Editar jogo vai para o formulário

## GitHub (20 dez)
- [ ] Explicar e configurar o que pode sincronizar: código no GitHub; jogos, banners, tarefas, conquistas e contas permanecem protegidos no Lovable Cloud

## Página do jogo e arquivos (21 dez)
- [x] Exibir os dados cadastrados em ordem: About, Game Info, How to Play, Controls e Pro Tips, preservando o fundo
- [x] Acrescentar You might like it após os dados, com jogos publicados e sem repetir o jogo aberto
- [x] Aproximar o mascote e o nome no cabeçalho
- [ ] Verificar a página em computador e celular e confirmar compilação
- [ ] Guardar arquivos dos jogos na pasta sitefiles no GitHub — aguarda o endereço completo do repositório e uma conexão disponível; não enviar contas ou segredos
- [x] Versão abaixo da orientação nos formulários Admin e Developer Portal, preservada na aprovação e exibida como Update após a data de publicação

## Aparência, lojas e IA (22 dez)
- [ ] Links opcionais por jogo no Admin e Developer Portal; botões antes das recomendações
- [ ] Remover cores do seletor de fundos; mascote e cor visual compartilhados no Admin
- [ ] Renovação mensal UTC da quota interna da IA; manter ferramentas de criação existentes
- [ ] Testes focados e verificação visual
- [ ] GitHub sitefiles — aguarda URL do repositório e conexão por administrador do workspace
- [ ] IA para gerar jogos e telas HTML como rascunhos revisáveis; não alterar o código principal; usa o OpenRouter já existente

- [ ] Criar repositório e guardar jogos/banners automaticamente — bloqueado sem conexão GitHub; contas e segredos não serão enviados. GitHub não gera domínios automaticamente.

## Pedido de 23 dezembro — ordem rigorosa
- [ ] 1. Chamadas WebRTC, sinalização privada, entrada global e painel arrastável
- [ ] 2. Autenticação opcional inicial e aviso de progresso
- [ ] 3. Aviso global editável no AP
- [ ] 4. Bloqueios no perfil/chat e aplicação no servidor
- [ ] 5. Cores e ícones persistentes — aguarda imagens
- [ ] 6. Limpeza de jogos/AP e Developers externo
- [ ] 7. Upload completo de jogos sem links e execução de dependências
- [ ] 8. Contador de tempo autenticado persistente
- [ ] 9. XP e prémios cada cinco níveis configuráveis no AP
- [ ] 10. FarlandPass até 30 — aguarda referência
- [ ] 11. Corrigir roleta e entrega
- [ ] 12. Olimpíadas — aguarda endereço externo
- [ ] 13. Importar/escolher cores disponíveis
- [ ] 14. Notificações nativas, sons e não lidos
- [ ] 15. Gravação in-game, editor, stories, shorts e feed social
- [ ] 16. Recordes entre amigos, pokes, presença e bónus XP
