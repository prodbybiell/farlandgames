import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSiteTexts } from '@/lib/site-texts';

const en = {
  'Published Date': 'Published Date', 'Update': 'Update',
  'About {title}': 'About {title}', 'Game Info': 'Game Info', 'Genre': 'Genre', 'Developer': 'Developer', 'Publisher': 'Publisher', 'Release Year': 'Release Year', 'Platform': 'Platform', 'Browser / FarlandGames App': 'Browser / FarlandGames App', 'Multiplayer': 'Multiplayer', 'Mobile Support': 'Mobile Support', 'Difficulty': 'Difficulty', 'Game Modes': 'Game Modes', 'Yes': 'Yes', 'No': 'No', 'Not provided': 'Not provided', 'How to Play {title}': 'How to Play {title}', 'Controls': 'Controls', 'Pro Tips & Strategies': 'Pro Tips & Strategies', 'You might like it': 'You might like it', 'No other games published yet.': 'No other games published yet.',
  siteTexts: 'Site texts', textField: 'Text to change', textContent: 'Text content', restoreText: 'Restore default', showPlayButton: 'Show Play before starting', previewVideo: 'Preview video URL (optional)', editedMessage: 'edited', composeChat: 'Write in chat', chatChannel: 'Chat destination', globalChat: 'Global chat',
  themeColor: 'Theme color', language: 'Language', siteThemes: 'Site themes', defaultBackground: 'Default background', manageBackgrounds: 'Site backgrounds', backgroundName: 'Background name', backgroundImage: 'Background image', noBackgrounds: 'No backgrounds published yet.', backgroundFileError: 'Choose a PNG, JPG or WebP image up to 10 MB.', deleteBackgroundConfirm: 'Delete this background?',
  farcoins: 'Farcoins', reward: 'Reward', minSeconds: 'Minimum time in game (seconds)', rewardCoins: 'Farcoins reward', playGame: 'Play / Open game', claimCoins: 'Claim Farcoins', claimed: 'Claimed', secondsLeft: 's left', openFirst: 'Open the game to start the timer', readyClaim: 'Ready to claim!', manageCoins: 'Manage user Farcoins', userEmail: 'User e-mail', find: 'Find', currentBalance: 'Current balance', setBalance: 'Set balance', addRemove: 'Add / remove', amount: 'Amount', userNotFound: 'No user with this e-mail.', publishNow: 'Publish now', nextUpdate: 'Save for next update', hiddenDraft: 'Hidden', awaitingUpdate: 'Awaiting update', publishUpdate: 'Publish update', publishUpdateConfirm: 'Publish every queued item now?', publishedCount: 'items published', nothingQueued: 'Nothing queued.', visibility: 'Visibility', paidGame: 'Paid game', price: 'Price (optional)', mustBuy: 'This game must be purchased before playing.', purchased: 'Game unlocked!', buyFor: 'Buy for', signInToBuy: 'Sign in to buy', notEnoughCoins: 'You don\'t have enough Farcoins. Complete daily tasks to earn more!',
  news: 'Latest update', noNews: 'No updates published yet.', newsTitle: 'Update title', newsBody: 'What changed?', manageNews: 'Site updates', dailyTasks: 'Daily game tasks', noTasks: 'No tasks for today.', taskTitle: 'Task title', taskDescription: 'Goal', taskDate: 'Day (UTC)', taskGame: 'Game', completeTask: 'Mark completed', completedTask: 'Completed', signInTasks: 'Log in to complete tasks', chat: 'Player chat', noMessages: 'No messages yet.', chatName: 'Display name', chatMessage: 'Message', sendMessage: 'Send message', signInChat: 'Log in to join the chat', loadError: 'Could not load. Try again.', retry: 'Retry', confirmCommunityDelete: 'Delete this item?', taskSelfReported: 'Self-reported completion', todayUtc: 'Today · UTC',
  advertising: 'Advertising', adsInactive: 'Not active · AdSense approval required', adsPlan: 'One ad after the catalog and one below each game. No pop-ups or interruptions.', adsNext: 'Register your site with AdSense. After approval, provide your publisher code and ad-unit codes to activate ads with privacy settings.', adsRegister: 'Register with AdSense',
  developerPortal: 'Developer Portal', submitGame: 'Submit a game', authorName: 'Creator / publisher name', by: 'By', reviewNotice: 'Games are published only after admin approval. Edited games return for review.', signInSubmit: 'Log in to submit a game', sendReview: 'Send for review', mySubmissions: 'My submissions', noSubmissions: 'No submissions yet.', pending: 'Pending', approved: 'Approved', rejected: 'Rejected', submitted: 'Sent for review!', reviewQueue: 'Games awaiting review', noPending: 'No games awaiting review.', approve: 'Approve & publish', reject: 'Reject', previewGame: 'Open game for review', fileAttached: 'HTML file attached', requiredFields: 'Enter the title and creator name.',
  embedNav: "Embed / HTML", embedTitle: "Embed our games on your site", embedIntro: "Copy the embed code or download a ready HTML file to put any FarlandGames game on your own website.", embedCode: "Embed code", gameLink: "Game link", copyText: "Copy", copiedText: "Copied!", downloadHtml: "Download .html", noEmbed: "No games published yet.",
  home: "Home", recent: "Recently Played", categories: "Categories", search: "Search games...",
  login: "Log in", logout: "Log out", signup: "Sign up", admin: "Admin Panel",
  empty: "No games published yet. Check back soon!", noResults: "No games match your search.",
  noRecent: "Games you play will show up here.", allGames: "All games",
  submitTitle: "Credits, Contact & Game Submission", copy: "Copy Email", copied: "Email copied!",
  submitText: "Need to get in touch or want to submit your game? Send an email for general inquiries or game review — if approved, your game gets featured on the site!",
  email: "Email", password: "Password", haveAccount: "Already have an account? Log in", noAccount: "No account? Sign up",
  checkEmail: "Check your email to confirm your account.", fullscreen: "Fullscreen", back: "Back",
  notFound: "Game not found.", addGame: "Add game", editGame: "Edit game", title: "Game title",
  description: "Description / Controls", category: "Category", thumbnail: "Cover image",
  uploadFile: "Upload file", imageUrl: "Image URL", redirectUrl: "Redirect to official site (optional)", redirectHint: "If filled, players opening this game are sent to this site.", sourceType: "Game source", external: "External link (URL/Embed)",
  htmlFile: "Upload .html file", gameUrl: "Game URL", save: "Save", cancel: "Cancel", edit: "Edit", delete: "Delete",
  confirmDelete: "Delete this game?", published: "Published", existing: "Existing games", noGamesAdmin: "No games yet. Add your first one above.",
  saved: "Saved!", forbidden: "Admins only.", loading: "Loading...", play: "Play",
  players: "players", visits: "visits",
  cat_io: ".io", cat_arcade: "Arcade", cat_strategy: "Strategy", cat_simulation: "Simulation", cat_platformer: "Platform", cat_horror: "Horror", cat_survival: "Survival", cat_clicker: "Clicker", cat_board: "Board games", cat_music: "Music",
  cat_action: "Action", cat_adventure: "Adventure", cat_puzzle: "Puzzle", cat_racing: "Racing",
  cat_sports: "Sports", cat_shooting: "Shooting", cat_casual: "Casual", cat_multiplayer: "Multiplayer",
  buyFarcoins: "Buy Farcoins", buyFarcoinsSubtitle: "Top up your Farcoins balance to unlock paid games forever.",
  packagesIllustrativeNote: "Illustrative packages — final pricing and checkout activate as soon as payments are connected.",
  buyPackage: "Buy package", checkoutNotConnected: "Payment checkout is ready to connect. Ask the owner to connect a payment provider.",
  mostPopular: "Most popular",
  username: "Username", usernameOrEmail: "Username or email", usernameHint: "2 to 50 characters, unique across FarlandGames.",
  usernameTaken: "This username is already taken.", usernameInvalid: "Username must be 2–50 characters with no slashes.",
  invalidCredentials: "Invalid username/email or password.",
  myProfile: "My Profile", accountSettings: "Account Settings", memberSince: "Member since",
  privateBalance: "Your Farcoins balance (visible only to you)", editProfile: "Edit profile",
  profileAvatar: "Profile photo", changeAvatar: "Change photo", removeAvatar: "Remove photo",
  avatarFileError: "Choose a PNG, JPG or WebP image up to 5 MB.", profileNotFound: "Player profile not found.",
  currentPassword: "Current password", newPassword: "New password", changePassword: "Change password",
  passwordUpdated: "Password updated!",
  continuePlaying: "Continue playing", favoriteGames: "Favorite games", popularGames: "Popular games",
  recommendedGames: "Recommended for you", topRatedGames: "Top rated", recentlyAdded: "Recently added",
  favorite: "Favorite", favorited: "Favorited", addFavorite: "Add to favorites", removeFavorite: "Remove from favorites",
  addedFavorite: "Added to favorites!", removedFavorite: "Removed from favorites.", signInFavorites: "Log in to save favorites across devices.",
  noFavorites: "Click the heart on any game to save it here.",
  userManagement: "User Management", chatModeration: "Chat Moderation", activeBans: "Active Bans", moderationHistory: "Moderation History",
  roleManagement: "Roles & Colors", catalogAdmin: "Catalog & Site",
  searchUsers: "Search by username or email...", banUser: "Ban user", unbanUser: "Unban",
  banReason: "Ban reason", banDuration: "Duration", banRemaining: "Time remaining", banEndsAt: "Ends at",
  accountBannedTitle: "Your account is suspended",
  bannedRestrictionNotice: "While suspended, you can only contact the administrators via support chat or log out.",
  contactAdmins: "Support chat with admins",
  confirmUnban: "Remove this ban and immediately restore account access?",
  banApplied: "Ban applied.", banRemoved: "Ban removed and access restored.",
  statusActive: "Active", statusExpired: "Expired", statusRevoked: "Revoked",
  bannedBy: "Banned by", unbannedBy: "Unbanned by", noUsersFound: "No users found.", noBans: "No bans recorded.", noLogs: "No moderation actions yet.",
  searchChatMessages: "Search chat messages...", messageDeleted: "Message deleted.",
  roleUpdated: "Role updated!", roleStyleUpdated: "Role style updated!", ownerOnlyRoles: "Only the Owner can manage roles and badge colors.",
  badgeTextColor: "Text color", badgeBgColor: "Badge background", roleLabel: "Badge label",
  continueWithGoogle: "Continue with Google", continueWithApple: "Continue with Apple", continueWithMicrosoft: "Continue with Microsoft",
  orContinueWith: "or with email", socialAuthFailed: "Could not complete sign-in. Try again.",
  adminAi: "Admin AI", adminAiIntro: "Ask to inspect or change any site data, or attach images, HTML games, or MP4 trailers to upload and publish.",
  adminAiPlaceholder: "Ask the Admin AI to read or update the site...", adminAiStop: "Stop", adminAiClear: "Clear",
  gameOrientation: 'Screen orientation', orientation_both: 'Landscape and portrait', orientation_landscape: 'Landscape', orientation_portrait: 'Portrait',
  gameEngine: 'Game engine', selectGameEngine: 'Choose the engine', gameCategories: 'Categories (up to 10)', removeCategory: 'Remove category', searchCategories: 'Search categories...', noCategoriesFound: 'No categories found.',
  gameInfo: 'Game info', developer: 'Developer', publisher: 'Publisher', releaseYear: 'Release year', multiplayer: 'Multiplayer', mobileSupport: 'Mobile support', difficulty: 'Difficulty', gameModes: 'Game modes', howToPlay: 'How to Play', controls: 'Controls', controlInput: 'Key / command', controlAction: 'Action', removeControl: 'Remove control', addControl: 'Add control', proTips: 'Pro Tips',
  gameFolder: 'Complete game folder', chooseGameFolder: 'Choose a folder with HTML, Build and other game files', folderFilesSelected: '{count} files selected.', existingFolderKept: 'The current folder will be kept unless you choose another one.', folderUploadError: 'Could not use this folder.', folderUploadHint: 'The folder must contain index.html at its root, with up to 500 files and 500 MB in total.',
  aboutGame: 'About {title}', youMightLike: 'You might like it', platform: 'Platform', browserApp: 'Browser / FarlandGames App', yes: 'Yes', no: 'No',
};
const pt: typeof en = {
  'Published Date': 'Data de publicação', 'Update': 'Atualização',
  'About {title}': 'Sobre {title}', 'Game Info': 'Informações do jogo', 'Genre': 'Gêneros', 'Developer': 'Desenvolvedor', 'Publisher': 'Publicador', 'Release Year': 'Ano de lançamento', 'Platform': 'Plataforma', 'Browser / FarlandGames App': 'Navegador / App FarlandGames', 'Multiplayer': 'Multijogador', 'Mobile Support': 'Suporte para celular', 'Difficulty': 'Dificuldade', 'Game Modes': 'Modos de jogo', 'Yes': 'Sim', 'No': 'Não', 'Not provided': 'Não informado', 'How to Play {title}': 'Como jogar {title}', 'Controls': 'Controles', 'Pro Tips & Strategies': 'Dicas e estratégias', 'You might like it': 'Você também pode gostar', 'No other games published yet.': 'Ainda não há outros jogos publicados.',
  siteTexts: 'Textos do site', textField: 'Texto a alterar', textContent: 'Conteúdo do texto', restoreText: 'Restaurar padrão', showPlayButton: 'Mostrar Play antes de iniciar', previewVideo: 'URL do vídeo de apresentação (opcional)', editedMessage: 'editada', composeChat: 'Escrever no chat', chatChannel: 'Destino da mensagem', globalChat: 'Chat geral',
  themeColor: 'Cor do tema', language: 'Idioma', siteThemes: 'Temas do site', defaultBackground: 'Fundo padrão', manageBackgrounds: 'Fundos do site', backgroundName: 'Nome do fundo', backgroundImage: 'Imagem do fundo', noBackgrounds: 'Nenhum fundo publicado ainda.', backgroundFileError: 'Escolha uma imagem PNG, JPG ou WebP de até 10 MB.', deleteBackgroundConfirm: 'Excluir este fundo?',
  farcoins: 'Farcoins', reward: 'Recompensa', minSeconds: 'Tempo mínimo no jogo (segundos)', rewardCoins: 'Recompensa em Farcoins', playGame: 'Jogar / Abrir jogo', claimCoins: 'Resgatar Farcoins', claimed: 'Resgatado', secondsLeft: 's restantes', openFirst: 'Abra o jogo para iniciar a contagem', readyClaim: 'Pronto para resgatar!', manageCoins: 'Gerenciar Farcoins de usuários', userEmail: 'E-mail do usuário', find: 'Buscar', currentBalance: 'Saldo atual', setBalance: 'Definir saldo', addRemove: 'Adicionar / remover', amount: 'Quantidade', userNotFound: 'Nenhum usuário com este e-mail.', publishNow: 'Publicar agora', nextUpdate: 'Guardar para próxima update', hiddenDraft: 'Oculto', awaitingUpdate: 'Aguardando update', publishUpdate: 'Publicar update', publishUpdateConfirm: 'Publicar agora todos os itens da fila?', publishedCount: 'itens publicados', nothingQueued: 'Nada na fila.', visibility: 'Visibilidade', paidGame: 'Jogo pago', price: 'Preço (opcional)', mustBuy: 'Este jogo precisa ser comprado antes de jogar.', purchased: 'Jogo liberado!', buyFor: 'Comprar por', signInToBuy: 'Entre para comprar', notEnoughCoins: 'Você não tem Farcoins suficientes. Faça as tarefas diárias para ganhar mais!',
  news: 'Última atualização', noNews: 'Nenhuma novidade publicada ainda.', newsTitle: 'Título da atualização', newsBody: 'O que mudou?', manageNews: 'Novidades do site', dailyTasks: 'Tarefas diárias de jogos', noTasks: 'Nenhuma tarefa para hoje.', taskTitle: 'Título da tarefa', taskDescription: 'Objetivo', taskDate: 'Dia (UTC)', taskGame: 'Jogo', completeTask: 'Marcar concluída', completedTask: 'Concluída', signInTasks: 'Entrar para concluir tarefas', chat: 'Chat dos jogadores', noMessages: 'Nenhuma mensagem ainda.', chatName: 'Nome no chat', chatMessage: 'Mensagem', sendMessage: 'Enviar mensagem', signInChat: 'Entrar para participar do chat', loadError: 'Não foi possível carregar. Tente novamente.', retry: 'Tentar novamente', confirmCommunityDelete: 'Excluir este item?', taskSelfReported: 'Conclusão informada pelo jogador', todayUtc: 'Hoje · UTC',
  advertising: 'Publicidade', adsInactive: 'Desativada · aprovação do AdSense necessária', adsPlan: 'Um anúncio após a lista e um abaixo de cada jogo. Sem pop-ups nem interrupções.', adsNext: 'Cadastre o site no AdSense. Após a aprovação, envie o código de editor e os códigos dos blocos para ativar anúncios com opções de privacidade.', adsRegister: 'Cadastrar no AdSense',
  developerPortal: 'Portal de Desenvolvedores', submitGame: 'Enviar um jogo', authorName: 'Nome do criador / de quem publicou', by: 'Por', reviewNotice: 'Os jogos só são publicados após aprovação do administrador. Jogos editados voltam para avaliação.', signInSubmit: 'Entrar para enviar um jogo', sendReview: 'Enviar para avaliação', mySubmissions: 'Meus envios', noSubmissions: 'Nenhum jogo enviado ainda.', pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado', submitted: 'Enviado para avaliação!', reviewQueue: 'Jogos aguardando avaliação', noPending: 'Nenhum jogo aguardando avaliação.', approve: 'Aprovar e publicar', reject: 'Recusar', previewGame: 'Abrir jogo para avaliação', fileAttached: 'Arquivo HTML anexado', requiredFields: 'Preencha o título e o nome do criador.',
  embedNav: "Embed / HTML", embedTitle: "Coloque nossos jogos no seu site", embedIntro: "Copie o código embed ou baixe um arquivo HTML pronto para colocar qualquer jogo da FarlandGames no seu próprio site.", embedCode: "Código embed", gameLink: "Link do jogo", copyText: "Copiar", copiedText: "Copiado!", downloadHtml: "Baixar .html", noEmbed: "Nenhum jogo publicado ainda.",
  home: "Início", recent: "Jogados recentemente", categories: "Categorias", search: "Buscar jogos...",
  login: "Entrar", logout: "Sair", signup: "Cadastrar", admin: "Painel Admin",
  empty: "Nenhum jogo publicado ainda. Volte em breve!", noResults: "Nenhum jogo encontrado.",
  noRecent: "Os jogos que você jogar aparecerão aqui.", allGames: "Todos os jogos",
  submitTitle: "Créditos, Contato e Envio de Jogos", copy: "Copiar e-mail", copied: "E-mail copiado!",
  submitText: "Precisa entrar em contato ou quer enviar o seu jogo? Mande um e-mail para dúvidas ou avaliação — se aprovado, ele entra no site!",
  email: "E-mail", password: "Senha", haveAccount: "Já tem conta? Entrar", noAccount: "Sem conta? Cadastre-se",
  checkEmail: "Verifique seu e-mail para confirmar a conta.", fullscreen: "Tela cheia", back: "Voltar",
  notFound: "Jogo não encontrado.", addGame: "Adicionar jogo", editGame: "Editar jogo", title: "Título do jogo",
  description: "Descrição / Controles", category: "Categoria", thumbnail: "Imagem de capa",
  uploadFile: "Enviar arquivo", imageUrl: "URL da imagem", redirectUrl: "Redirecionar para o site oficial (opcional)", redirectHint: "Se preencher, quem abrir o jogo é levado para esse site.", sourceType: "Origem do jogo", external: "Link externo (URL/Embed)",
  htmlFile: "Enviar arquivo .html", gameUrl: "URL do jogo", save: "Salvar", cancel: "Cancelar", edit: "Editar", delete: "Excluir",
  confirmDelete: "Excluir este jogo?", published: "Publicado", existing: "Jogos existentes", noGamesAdmin: "Nenhum jogo ainda. Adicione o primeiro acima.",
  saved: "Salvo!", forbidden: "Apenas administradores.", loading: "Carregando...", play: "Jogar",
  players: "jogadores", visits: "visitas",
  cat_io: ".io", cat_arcade: "Arcade", cat_strategy: "Estratégia", cat_simulation: "Simulação", cat_platformer: "Plataforma", cat_horror: "Terror", cat_survival: "Sobrevivência", cat_clicker: "Clicker", cat_board: "Tabuleiro", cat_music: "Música",
  cat_action: "Ação", cat_adventure: "Aventura", cat_puzzle: "Quebra-cabeça", cat_racing: "Corrida",
  cat_sports: "Esportes", cat_shooting: "Tiro", cat_casual: "Casual", cat_multiplayer: "Multijogador",
  buyFarcoins: "Buy Farcoins", buyFarcoinsSubtitle: "Carregue o seu saldo de Farcoins para desbloquear jogos pagos para sempre.",
  packagesIllustrativeNote: "Pacotes ilustrativos (não definitivos) — o checkout real fica ativo assim que o fornecedor de pagamentos for ligado.",
  buyPackage: "Comprar pacote", checkoutNotConnected: "O checkout está preparado para integração. Ligue o fornecedor de pagamentos para ativar compras reais.",
  mostPopular: "Mais popular",
  username: "Nome de utilizador", usernameOrEmail: "Nome de utilizador ou e-mail", usernameHint: "Mínimo 2 e máximo 50 caracteres, exclusivo na FarlandGames.",
  usernameTaken: "Este nome de utilizador já está em uso.", usernameInvalid: "O nome deve ter entre 2 e 50 caracteres, sem barras.",
  invalidCredentials: "Nome de utilizador/e-mail ou senha inválidos.",
  myProfile: "Meu Perfil", accountSettings: "Configurações da Conta", memberSince: "Conta criada em",
  privateBalance: "Seu saldo de Farcoins (visível apenas para você)", editProfile: "Editar perfil",
  profileAvatar: "Foto de perfil", changeAvatar: "Alterar foto", removeAvatar: "Remover foto",
  avatarFileError: "Escolha uma imagem PNG, JPG ou WebP de até 5 MB.", profileNotFound: "Perfil de utilizador não encontrado.",
  currentPassword: "Senha atual", newPassword: "Nova senha", changePassword: "Alterar senha",
  passwordUpdated: "Senha atualizada!",
  continuePlaying: "Continuar jogando", favoriteGames: "Jogos favoritos", popularGames: "Jogos populares",
  recommendedGames: "Recomendados para você", topRatedGames: "Mais bem avaliados", recentlyAdded: "Adicionados recentemente",
  favorite: "Favoritar", favorited: "Favorito", addFavorite: "Adicionar aos favoritos", removeFavorite: "Remover dos favoritos",
  addedFavorite: "Adicionado aos favoritos!", removedFavorite: "Removido dos favoritos.", signInFavorites: "Entre na conta para sincronizar seus favoritos.",
  noFavorites: "Clique no coração de qualquer jogo para guardá-lo aqui.",
  userManagement: "Gerenciamento de Usuários", chatModeration: "Moderação do Chat", activeBans: "Banimentos Ativos", moderationHistory: "Histórico de Moderação",
  roleManagement: "Cargos e Cores", catalogAdmin: "Catálogo e Site",
  searchUsers: "Pesquisar por nome ou e-mail...", banUser: "Banir", unbanUser: "Remover banimento",
  banReason: "Motivo do banimento", banDuration: "Duração", banRemaining: "Tempo restante", banEndsAt: "Termina em",
  accountBannedTitle: "A sua conta está banida",
  bannedRestrictionNotice: "Enquanto o banimento estiver ativo, você só pode falar com os administradores pelo chat exclusivo ou fazer logout.",
  contactAdmins: "Chat exclusivo com administradores",
  confirmUnban: "Remover este banimento e restaurar imediatamente o acesso da conta?",
  banApplied: "Banimento aplicado.", banRemoved: "Banimento removido e acesso restaurado.",
  statusActive: "Ativo", statusExpired: "Expirado", statusRevoked: "Removido",
  bannedBy: "Aplicado por", unbannedBy: "Removido por", noUsersFound: "Nenhum utilizador encontrado.", noBans: "Nenhum banimento registado.", noLogs: "Nenhuma ação de moderação registada.",
  searchChatMessages: "Pesquisar mensagens do chat...", messageDeleted: "Mensagem apagada.",
  roleUpdated: "Cargo atualizado!", roleStyleUpdated: "Estilo do cargo atualizado!", ownerOnlyRoles: "Apenas o Owner pode gerir cargos e cores de distintivos.",
  badgeTextColor: "Cor do texto", badgeBgColor: "Fundo do distintivo", roleLabel: "Rótulo do cargo",
  continueWithGoogle: "Continuar com Google", continueWithApple: "Continuar com a Apple", continueWithMicrosoft: "Continuar com Microsoft",
  orContinueWith: "ou com e-mail", socialAuthFailed: "Não foi possível concluir o login. Tente novamente.",
  adminAi: "IA Admin", adminAiIntro: "Peça para consultar ou alterar qualquer dado do site, ou anexe imagens, jogos HTML ou trailers MP4 para enviar e publicar.",
  adminAiPlaceholder: "Peça à IA Admin para consultar ou alterar o site...", adminAiStop: "Parar", adminAiClear: "Limpar",
  gameOrientation: 'Orientação do ecrã', orientation_both: 'Horizontal e vertical', orientation_landscape: 'Horizontal', orientation_portrait: 'Vertical',
  gameEngine: 'Motor do jogo', selectGameEngine: 'Escolha o motor', gameCategories: 'Categorias (até 10)', removeCategory: 'Remover categoria', searchCategories: 'Pesquisar categorias...', noCategoriesFound: 'Nenhuma categoria encontrada.',
  gameInfo: 'Informações do jogo', developer: 'Developer', publisher: 'Publisher', releaseYear: 'Ano de lançamento', multiplayer: 'Multijogador', mobileSupport: 'Suporte para telemóvel', difficulty: 'Dificuldade', gameModes: 'Modos de jogo', howToPlay: 'Como jogar', controls: 'Controlos', controlInput: 'Tecla / comando', controlAction: 'Ação', removeControl: 'Remover controlo', addControl: 'Adicionar controlo', proTips: 'Dicas profissionais',
  gameFolder: 'Pasta completa do jogo', chooseGameFolder: 'Escolha uma pasta com HTML, Build e os outros ficheiros do jogo', folderFilesSelected: '{count} ficheiros selecionados.', existingFolderKept: 'A pasta atual será mantida, a menos que escolha outra.', folderUploadError: 'Não foi possível usar esta pasta.', folderUploadHint: 'A pasta deve conter index.html na raiz, com no máximo 500 ficheiros e 500 MB no total.',
  aboutGame: 'Sobre {title}', youMightLike: 'Também pode gostar', platform: 'Plataforma', browserApp: 'Navegador / App FarlandGames', yes: 'Sim', no: 'Não',
};

const chatKeys = ['home','recent','categories','search','login','logout','chat','noMessages','chatName','chatMessage','sendMessage','signInChat','siteThemes','defaultBackground','themeColor','language','play','loading','retry','allGames','news','dailyTasks'] as const;
type Partial18 = Partial<Record<keyof typeof en, string>>;
const mk = (v: string[]): Partial18 => Object.fromEntries(chatKeys.map((k, i) => [k, v[i]]));
const es = mk(['Inicio','Jugados recientemente','Categorías','Buscar juegos...','Entrar','Salir','Chat de jugadores','Aún no hay mensajes.','Nombre en el chat','Mensaje','Enviar mensaje','Inicia sesión para unirte al chat','Temas del sitio','Fondo predeterminado','Color del tema','Idioma','Jugar','Cargando...','Reintentar','Todos los juegos','Última actualización','Tareas diarias']);
const fr = mk(['Accueil','Joués récemment','Catégories','Rechercher des jeux...','Connexion','Déconnexion','Chat des joueurs','Aucun message.','Pseudo','Message','Envoyer','Connectez-vous pour rejoindre le chat','Thèmes du site','Fond par défaut','Couleur du thème','Langue','Jouer','Chargement...','Réessayer','Tous les jeux','Dernière mise à jour','Tâches quotidiennes']);
const de = mk(['Startseite','Zuletzt gespielt','Kategorien','Spiele suchen...','Anmelden','Abmelden','Spieler-Chat','Noch keine Nachrichten.','Anzeigename','Nachricht','Senden','Melde dich an, um zu chatten','Seiten-Designs','Standardhintergrund','Designfarbe','Sprache','Spielen','Lädt...','Erneut versuchen','Alle Spiele','Neuestes Update','Tägliche Aufgaben']);
const it = mk(['Home','Giocati di recente','Categorie','Cerca giochi...','Accedi','Esci','Chat dei giocatori','Ancora nessun messaggio.','Nome nella chat','Messaggio','Invia','Accedi per entrare nella chat','Temi del sito','Sfondo predefinito','Colore del tema','Lingua','Gioca','Caricamento...','Riprova','Tutti i giochi','Ultimo aggiornamento','Attività giornaliere']);
const ja = mk(['ホーム','最近プレイ','カテゴリー','ゲームを検索...','ログイン','ログアウト','プレイヤーチャット','まだメッセージはありません。','表示名','メッセージ','送信','ログインしてチャットに参加','サイトテーマ','デフォルト背景','テーマカラー','言語','プレイ','読み込み中...','再試行','すべてのゲーム','最新アップデート','デイリータスク']);
const ru = mk(['Главная','Недавние','Категории','Поиск игр...','Войти','Выйти','Чат игроков','Сообщений пока нет.','Имя в чате','Сообщение','Отправить','Войдите, чтобы общаться','Темы сайта','Фон по умолчанию','Цвет темы','Язык','Играть','Загрузка...','Повторить','Все игры','Последнее обновление','Ежедневные задания']);
export const LANGS = { en: "English", pt: "Português", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano", ja: "日本語", ru: "Русский" } as const;
export type Lang = keyof typeof LANGS;
export type TKey = keyof typeof en;
const dicts: Record<Lang, Partial18> = { en, pt, es, fr, de, it, ja, ru };
export const TEXT_KEYS = Object.keys(en) as TKey[];
export const baseText = (lang: Lang, key: TKey): string => dicts[lang][key] ?? en[key];
export const HUES = [285, 0, 25, 50, 90, 145, 175, 200, 230, 255, 320, 345];

export type TParams = Record<string, string | number>;
export function fillText(text: string, params?: TParams): string { return params ? text.replace(/\{(\w+)\}/g, (match, name: string) => name in params ? String(params[name]) : match) : text; }
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string, params?: TParams) => string; theme: "dark" | "light"; toggleTheme: () => void; hue: number; setHue: (h: number) => void };
const PrefsContext = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const texts = useSiteTexts();
  const [lang, setLangState] = useState<Lang>("en");
  const [hue, setHueState] = useState(285);
  useEffect(() => { document.documentElement.style.setProperty("--hue", String(hue)); }, [hue]);
  const setHue = (h: number) => { setHueState(h); localStorage.setItem("fg-hue", String(h)); };
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const l = localStorage.getItem("fg-lang");
    if (l && l in LANGS) setLangState(l as Lang);
    const h = Number(localStorage.getItem("fg-hue")); if (localStorage.getItem("fg-hue") && !isNaN(h)) setHueState(h);
    if (localStorage.getItem("fg-theme") === "light") setTheme("light");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.lang = lang;
  }, [theme, lang]);
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("fg-lang", l); };
  const toggleTheme = () => setTheme((p) => { const n = p === "dark" ? "light" : "dark"; localStorage.setItem("fg-theme", n); return n; });
  return <PrefsContext.Provider value={{ lang, setLang, t: (k, params) => fillText(texts.data?.[`${lang}:${k}`] ?? (k in en ? baseText(lang, k as TKey) : k), params), theme, toggleTheme, hue, setHue }}>{children}</PrefsContext.Provider>;
}
export function usePrefs() {
  const c = useContext(PrefsContext);
  if (!c) throw new Error("PrefsProvider missing");
  return c;
}
