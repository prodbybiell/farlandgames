export type UploadTarget = "auto" | "background" | "thumb" | "intro_bg" | "html" | "video";
export type AttachmentKind = "background" | "thumb" | "intro_bg" | "html" | "video";

export type AdminAiAttachment = {
  name: string;
  kind: AttachmentKind;
  mimeType: string;
  bucket: "game-assets" | "site-backgrounds";
  path: string;
  url: string | null;
};

export type AdminAiActionLog = {
  tool: string;
  label: string;
  ok: boolean;
  summary: string;
};

export type AdminAiMessage = {
  role: "user" | "assistant";
  content: string;
  attachments?: AdminAiAttachment[] | undefined;
  actions?: AdminAiActionLog[] | undefined;
};

export const OWNER_AI_CREDITS = 500;
export const ADMIN_AI_CREDITS = 20;

export type AdminAiCredits = {
  used: number;
  limit: number;
  remaining: number;
  isOwner: boolean;
};

export function getAdminAiCreditLimit(isOwner: boolean): number {
  return isOwner ? OWNER_AI_CREDITS : ADMIN_AI_CREDITS;
}

export type AdminAiSseEvent =
  | { type: "status"; text: string }
  | { type: "delta"; text: string }
  | { type: "action"; action: AdminAiActionLog }
  | { type: "credits"; credits: AdminAiCredits }
  | { type: "done"; mutated: boolean }
  | { type: "error"; message: string };

export const MAX_ADMIN_AI_MESSAGES = 30;
export const MAX_ADMIN_AI_ATTACHMENTS = 5;

const BG_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);
const IMG_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX_BG_BYTES = 10 * 1024 * 1024;
const MAX_ASSET_BYTES = 50 * 1024 * 1024;

export type UploadPlan =
  | { ok: true; bucket: "game-assets" | "site-backgrounds"; folder: string; kind: AttachmentKind; contentType: string; safeName: string }
  | { ok: false; error: string };

export function classifyAdminUpload(
  file: { name: string; type: string; size: number },
  target: UploadTarget = "auto",
): UploadPlan {
  const name = file.name.trim();
  if (!name || file.size <= 0) return { ok: false, error: "Arquivo vazio ou inválido." };
  const lower = name.toLowerCase();
  const safeName = name.replace(/[^\w.-]/g, "_") || "item";
  const mime = (file.type || "").toLowerCase();

  const isHtml = mime === "text/html" || lower.endsWith(".html") || lower.endsWith(".htm");
  const isMp4 = mime === "video/mp4" || lower.endsWith(".mp4");
  const isBgImg = BG_MIMES.has(mime) || /\.(png|jpe?g|webp)$/i.test(lower);
  const isAnyImg = IMG_MIMES.has(mime) || /\.(png|jpe?g|webp|gif|avif)$/i.test(lower);

  if (target === "background") {
    if (!isBgImg) return { ok: false, error: "Fundos do site aceitam apenas PNG, JPG ou WebP." };
    if (file.size > MAX_BG_BYTES) return { ok: false, error: "Fundos do site devem ter no máximo 10 MB." };
    return { ok: true, bucket: "site-backgrounds", folder: "", kind: "background", contentType: mime || "image/png", safeName };
  }

  if (file.size > MAX_ASSET_BYTES) return { ok: false, error: "O arquivo excede o limite de 50 MB." };

  if (target === "html" || (target === "auto" && isHtml)) {
    if (!isHtml) return { ok: false, error: "Envie um arquivo .html para jogos HTML." };
    return { ok: true, bucket: "game-assets", folder: "html", kind: "html", contentType: "text/html", safeName };
  }

  if (target === "video" || (target === "auto" && isMp4)) {
    if (!isMp4) return { ok: false, error: "Envie um arquivo .mp4 para trailers." };
    return { ok: true, bucket: "game-assets", folder: "videos", kind: "video", contentType: "video/mp4", safeName };
  }

  if (target === "thumb" || target === "intro_bg" || (target === "auto" && isAnyImg)) {
    if (!isAnyImg) return { ok: false, error: "Envie uma imagem PNG, JPG, WebP, GIF ou AVIF." };
    const kind: AttachmentKind = target === "intro_bg" ? "intro_bg" : "thumb";
    return { ok: true, bucket: "game-assets", folder: "thumbs", kind, contentType: mime || "image/png", safeName };
  }

  return { ok: false, error: "Tipo de arquivo não suportado. Use imagem, .html ou .mp4." };
}