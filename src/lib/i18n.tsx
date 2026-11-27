import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const en = {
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
  cat_action: "Action", cat_adventure: "Adventure", cat_puzzle: "Puzzle", cat_racing: "Racing",
  cat_sports: "Sports", cat_shooting: "Shooting", cat_casual: "Casual", cat_multiplayer: "Multiplayer",
};
const pt: typeof en = {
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
  cat_action: "Ação", cat_adventure: "Aventura", cat_puzzle: "Quebra-cabeça", cat_racing: "Corrida",
  cat_sports: "Esportes", cat_shooting: "Tiro", cat_casual: "Casual", cat_multiplayer: "Multijogador",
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
export const HUES = [285, 0, 25, 50, 90, 145, 175, 200, 230, 255, 320, 345];

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string; theme: "dark" | "light"; toggleTheme: () => void; hue: number; setHue: (h: number) => void };
const PrefsContext = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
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
  return <PrefsContext.Provider value={{ lang, setLang, t: (k) => dicts[lang][k] ?? en[k], theme, toggleTheme, hue, setHue }}>{children}</PrefsContext.Provider>;
}
export function usePrefs() {
  const c = useContext(PrefsContext);
  if (!c) throw new Error("PrefsProvider missing");
  return c;
}
