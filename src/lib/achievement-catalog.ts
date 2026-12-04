import type { ACHIEVEMENT_ACTIONS } from "./festival-rules";

export type AchievementAction = keyof typeof ACHIEVEMENT_ACTIONS;
export type AchievementRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythical" | "ultra" | "impossible";

export type AchievementSeed = {
  title: string;
  description: string;
  rarity: AchievementRarity;
  action: AchievementAction;
  target_count: number;
  published: true;
};

type SeedGroup = {
  action: AchievementAction;
  prefix: string;
  targets: number[];
};

const GROUPS: SeedGroup[] = [
  { action: "account_created", prefix: "Bem-vindo à Farland", targets: [1] },
  { action: "set_avatar", prefix: "Nova Identidade", targets: [1] },
  { action: "account_days", prefix: "Veterano", targets: [1, 3, 7, 14, 30, 60, 90, 180, 365] },
  { action: "games_played", prefix: "Explorador", targets: [1, 3, 5, 10, 15, 20, 30, 40, 50, 75, 100, 150] },
  { action: "first_task", prefix: "Trabalhador Diário", targets: [2, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100] },
  { action: "favorites_count", prefix: "Colecionador", targets: [1, 3, 5, 10, 15, 20, 30, 40, 50, 75] },
  { action: "chat_messages", prefix: "Voz da Comunidade", targets: [1, 5, 10, 25, 50, 75, 100, 150, 250, 500, 750, 1000] },
  { action: "game_chat_messages", prefix: "Comentarista", targets: [1, 5, 10, 25, 50, 100, 250, 500] },
  { action: "game_chats_joined", prefix: "Sociável", targets: [1, 2, 3, 5, 10, 20] },
  { action: "farcoins_balance", prefix: "Tesouro", targets: [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000] },
  { action: "buy_farcoins", prefix: "Investidor", targets: [2, 3, 5, 10, 20, 50] },
  { action: "buy_game", prefix: "Biblioteca Premium", targets: [2, 3, 5, 10, 15, 25, 50] },
  { action: "festival_challenge", prefix: "Campeão da Festa", targets: [2, 3, 5, 10, 15, 25, 50, 75] },
  { action: "challenge_entries", prefix: "Desafiante", targets: [1, 3, 5, 10, 20, 35, 50] },
  { action: "festival_votes", prefix: "Eleitor", targets: [1, 2, 3, 5, 10, 20, 35] },
  { action: "codes_redeemed", prefix: "Caçador de Códigos", targets: [1, 2, 3, 5, 10, 20, 35] },
  { action: "friends_count", prefix: "Grande Amigo", targets: [1, 2, 3, 5, 10, 20, 35, 50] },
  { action: "support_creator", prefix: "Apoiante", targets: [1, 2, 3, 5, 10] },
  { action: "submissions_sent", prefix: "Criador em Ascensão", targets: [1, 2, 3, 5, 10, 20, 35] },
  { action: "submissions_approved", prefix: "Autor Publicado", targets: [1, 2, 3, 5, 10, 20] },
  { action: "achievements_unlocked", prefix: "Lenda das Conquistas", targets: [5, 10, 20, 35, 50, 75, 100, 150] },
];

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function plural(value: number, singular: string, pluralForm: string) {
  return `${value} ${value === 1 ? singular : pluralForm}`;
}

export function achievementDescription(action: AchievementAction, target: number): string {
  switch (action) {
    case "account_created": return "Crie sua conta FarlandGames.";
    case "set_avatar": return "Personalize seu perfil com uma foto.";
    case "account_days": return `Faça parte da FarlandGames há ${plural(target, "dia", "dias")}.`;
    case "games_played": return `Jogue ${plural(target, "jogo diferente", "jogos diferentes")}.`;
    case "first_task": return `Conclua ${plural(target, "tarefa diária", "tarefas diárias")}.`;
    case "favorites_count": return `Adicione ${plural(target, "jogo", "jogos")} aos favoritos.`;
    case "chat_messages": return `Envie ${plural(target, "mensagem", "mensagens")} nos chats.`;
    case "game_chat_messages": return `Envie ${plural(target, "mensagem", "mensagens")} nos chats de jogos.`;
    case "game_chats_joined": return target === 1 ? "Participe do chat de 1 jogo." : `Participe dos chats de ${target} jogos diferentes.`;
    case "farcoins_balance": return `Alcance um saldo de ${target.toLocaleString("pt-PT")} Farcoins.`;
    case "buy_farcoins": return `Conclua ${plural(target, "compra", "compras")} de Farcoins.`;
    case "buy_game": return `Compre ${plural(target, "jogo pago", "jogos pagos")}.`;
    case "festival_challenge": return `Conclua e receba aprovação em ${plural(target, "desafio da festa", "desafios da festa")}.`;
    case "challenge_entries": return `Inscreva-se em ${plural(target, "desafio da festa", "desafios da festa")}.`;
    case "festival_votes": return `Vote em ${plural(target, "votação da festa", "votações da festa")}.`;
    case "codes_redeemed": return `Resgate ${plural(target, "código de recompensa", "códigos de recompensa")}.`;
    case "friends_count": return `Forme ${plural(target, "amizade", "amizades")} na FarlandGames.`;
    case "support_creator": return `Apoie ${plural(target, "criador de conteúdo", "criadores de conteúdo")}.`;
    case "submissions_sent": return `Envie ${plural(target, "jogo", "jogos")} para avaliação.`;
    case "submissions_approved": return `Tenha ${plural(target, "jogo aprovado", "jogos aprovados")} e publicado${target === 1 ? "" : "s"}.`;
    case "achievements_unlocked": return `Desbloqueie ${plural(target, "conquista", "conquistas")}.`;
  }
}

function rarityFor(index: number, total: number): AchievementRarity {
  if (total > 1 && index === total - 1) return "ultra";
  const ratio = index / Math.max(1, total - 1);
  if (ratio >= 0.8) return "legendary";
  if (ratio >= 0.6) return "epic";
  if (ratio >= 0.4) return "rare";
  if (ratio >= 0.2) return "uncommon";
  return "common";
}

export const ACHIEVEMENT_SEED: AchievementSeed[] = GROUPS.flatMap((group) =>
  group.targets.map((target, index) => ({
    title: `${group.prefix} ${ROMAN[index]}`,
    description: achievementDescription(group.action, target),
    rarity: rarityFor(index, group.targets.length),
    action: group.action,
    target_count: target,
    published: true as const,
  })),
);

type ExtraGroup = {
  action: AchievementAction;
  prefix: string;
  tiers: Array<[number, AchievementRarity]>;
};

const EXTRA_GROUPS: ExtraGroup[] = [
  { action: "account_days", prefix: "Guardião do Tempo", tiers: [[45, "rare"], [120, "epic"], [270, "legendary"], [500, "mythical"], [730, "impossible"]] },
  { action: "games_played", prefix: "Mestre Explorador", tiers: [[2, "common"], [8, "uncommon"], [25, "rare"], [60, "epic"], [200, "mythical"], [300, "impossible"]] },
  { action: "first_task", prefix: "Maratonista Diário", tiers: [[4, "uncommon"], [12, "rare"], [40, "epic"], [150, "mythical"], [250, "ultra"], [500, "impossible"]] },
  { action: "favorites_count", prefix: "Curador Supremo", tiers: [[2, "common"], [8, "uncommon"], [25, "rare"], [100, "mythical"], [150, "impossible"]] },
  { action: "chat_messages", prefix: "Orador da Farland", tiers: [[3, "common"], [20, "uncommon"], [350, "epic"], [1500, "mythical"], [2500, "ultra"], [5000, "impossible"]] },
  { action: "game_chat_messages", prefix: "Analista de Jogos", tiers: [[15, "uncommon"], [75, "rare"], [150, "epic"], [1000, "mythical"], [2500, "impossible"]] },
  { action: "game_chats_joined", prefix: "Embaixador dos Chats", tiers: [[4, "uncommon"], [7, "rare"], [15, "epic"], [35, "mythical"], [75, "impossible"]] },
  { action: "farcoins_balance", prefix: "Magnata dos Farcoins", tiers: [[10, "common"], [750, "rare"], [1500, "epic"], [50000, "mythical"], [100000, "ultra"], [250000, "impossible"]] },
  { action: "buy_farcoins", prefix: "Patrocinador VIP", tiers: [[4, "uncommon"], [15, "epic"], [35, "mythical"], [100, "impossible"]] },
  { action: "buy_game", prefix: "Mecenas dos Jogos", tiers: [[4, "uncommon"], [8, "rare"], [35, "mythical"], [100, "impossible"]] },
  { action: "festival_challenge", prefix: "Lenda da Festa", tiers: [[4, "uncommon"], [8, "rare"], [20, "epic"], [100, "mythical"], [200, "impossible"]] },
  { action: "challenge_entries", prefix: "Gladiador dos Desafios", tiers: [[2, "common"], [7, "rare"], [15, "epic"], [75, "mythical"], [150, "impossible"]] },
  { action: "festival_votes", prefix: "Voz das Urnas", tiers: [[4, "uncommon"], [15, "epic"], [50, "mythical"], [100, "impossible"]] },
  { action: "codes_redeemed", prefix: "Decifrador Mestre", tiers: [[4, "uncommon"], [15, "epic"], [50, "mythical"], [100, "impossible"]] },
  { action: "friends_count", prefix: "Círculo Lendário", tiers: [[4, "uncommon"], [7, "rare"], [15, "epic"], [75, "mythical"], [150, "impossible"]] },
  { action: "support_creator", prefix: "Fã Dedicado", tiers: [[4, "uncommon"], [7, "rare"], [15, "mythical"], [30, "impossible"]] },
  { action: "submissions_sent", prefix: "Estúdio Independente", tiers: [[4, "uncommon"], [15, "epic"], [50, "mythical"], [100, "impossible"]] },
  { action: "submissions_approved", prefix: "Mestre Publicado", tiers: [[4, "rare"], [35, "mythical"], [75, "impossible"]] },
  { action: "achievements_unlocked", prefix: "Panteão das Conquistas", tiers: [[125, "legendary"], [175, "mythical"], [200, "ultra"], [240, "impossible"]] },
];

export const EXTRA_ACHIEVEMENT_SEED: AchievementSeed[] = EXTRA_GROUPS.flatMap((group) =>
  group.tiers.map(([target, rarity], index) => ({
    title: `${group.prefix} ${ROMAN[index]}`,
    description: achievementDescription(group.action, target),
    rarity,
    action: group.action,
    target_count: target,
    published: true as const,
  })),
);

export const ALL_SEEDED_ACHIEVEMENTS: AchievementSeed[] = [...ACHIEVEMENT_SEED, ...EXTRA_ACHIEVEMENT_SEED];
