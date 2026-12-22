import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import {
  MAX_ADMIN_AI_ATTACHMENTS,
  MAX_ADMIN_AI_MESSAGES,
  type AdminAiCredits,
  type AdminAiMessage,
  type AdminAiSseEvent,
} from "./admin-ai-types";
import { buildAdminSiteSnapshot } from "./admin-ai-context.server";
import { ADMIN_AI_TOOLS, executeAdminTool } from "./admin-ai-tools.server";
import { clientMessageAsUser } from "./ai-message-validation";

const MAX_TOOL_ROUNDS = 8;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODEL = process.env["OPENROUTER_MODEL"] || "openai/gpt-4o-mini";

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
        attachments: z
          .array(
            z.object({
              name: z.string().min(1).max(255),
              kind: z.enum(["background", "thumb", "intro_bg", "html", "video"]),
              mimeType: z.string().max(120),
              bucket: z.enum(["game-assets", "site-backgrounds"]),
              path: z.string().min(1).max(600),
              url: z.string().max(5000).nullable(),
            }),
          )
          .max(MAX_ADMIN_AI_ATTACHMENTS)
          .optional(),
      }),
    )
    .min(1)
    .max(MAX_ADMIN_AI_MESSAGES),
});

type ChatMessageParam =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | {
      role: "assistant";
      content: string | null;
      tool_calls?: Array<{
        id: string;
        type: "function";
        function: { name: string; arguments: string };
      }>;
    }
  | { role: "tool"; tool_call_id: string; content: string };

function createAuthedClient(url: string, key: string, token: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const h = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) new Headers(init.headers).forEach((v, k) => h.set(k, v));
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function formatChatMessages(instructions: string, messages: AdminAiMessage[]): ChatMessageParam[] {
  const formatted: ChatMessageParam[] = [{ role: "system", content: instructions }];
  for (const m of messages.slice(-MAX_ADMIN_AI_MESSAGES)) {
    const attachNote = m.attachments?.length
      ? `\n\n[Arquivos enviados pelo admin prontos para usar:\n${m.attachments
          .slice(0, MAX_ADMIN_AI_ATTACHMENTS)
          .map(
            (a) =>
              `- nome="${a.name}" tipo="${a.kind}" bucket="${a.bucket}" path="${a.path}" url="${a.url ?? ""}"`,
          )
          .join("\n")}]`
      : "";
    formatted.push(clientMessageAsUser({
      role: m.role,
      content: `${String(m.content ?? "").slice(0, 4000)}${attachNote}`,
    }));
  }
  return formatted;
}

function normalizeTools(rawTools: unknown): unknown[] {
  if (!Array.isArray(rawTools)) return [];
  return rawTools.map((tool) => {
    if (tool && typeof tool === "object" && "function" in tool && (tool as { function?: unknown }).function) {
      return tool;
    }
    const t = tool as { name?: string; description?: string; parameters?: unknown };
    return {
      type: "function",
      function: {
        name: t.name ?? "",
        description: t.description ?? "",
        parameters: t.parameters ?? { type: "object", properties: {} },
      },
    };
  });
}

export async function handleAdminAiRequest(request: Request): Promise<Response> {
  const url = process.env["SUPABASE_URL"];
  const pubKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const headerKey = request.headers.get("x-openrouter-api-key")?.trim();
  const openRouterKey = process.env["OPENROUTER_API_KEY"] || headerKey || "";

  if (!url || !pubKey) return Response.json({ error: "Backend indisponível." }, { status: 500 });
  if (!openRouterKey) {
    return Response.json(
      { error: "Informe uma chave do OpenRouter no chat ou configure OPENROUTER_API_KEY no servidor." },
      { status: 400 },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || token.split(".").length !== 3) return Response.json({ error: "Não autenticado." }, { status: 401 });

  const supabase = createAuthedClient(url, pubKey, token);
  const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
  const userId = claimsData?.claims?.sub;
  if (claimsErr || !userId) return Response.json({ error: "Sessão inválida." }, { status: 401 });

  const [adminRes, ownerRes] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "owner" }),
  ]);
  if (!adminRes.data) return Response.json({ error: "Apenas administradores podem usar a IA Admin." }, { status: 403 });
  const caller = { userId, isOwner: Boolean(ownerRes.data) };

  let body: z.infer<typeof requestSchema>;
  try {
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json(
        { error: "Mensagens ou anexos inválidos. Respeite os limites de tamanho e quantidade." },
        { status: 400 },
      );
    }
    body = parsed.data;
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  const { data: creditRows, error: creditErr } = await supabase.rpc("consume_admin_ai_credit");
  const creditRow = creditRows?.[0];
  if (creditErr || !creditRow) {
    return Response.json(
      { error: creditErr?.message || "Não foi possível verificar seus créditos da IA Admin." },
      { status: 403 },
    );
  }
  const initialCredits: AdminAiCredits = {
    used: creditRow.credits_used,
    limit: creditRow.credit_limit,
    remaining: creditRow.remaining,
    isOwner: creditRow.is_owner,
  };
  if (!creditRow.allowed) {
    return Response.json(
      {
        error: `Você atingiu o limite de créditos da IA Admin (${creditRow.credits_used}/${creditRow.credit_limit}).`,
        credits: initialCredits,
      },
      { status: 403 },
    );
  }

  const encoder = new TextEncoder();
  let closed = false;
  const send = (ctrl: ReadableStreamDefaultController<Uint8Array>, event: AdminAiSseEvent) => {
    if (closed) return;
    try {
      ctrl.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
    } catch {
      closed = true;
    }
  };

  const siteUrl = process.env["SITE_URL"] || new URL(request.url).origin;
  const tools = normalizeTools(ADMIN_AI_TOOLS);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let mutated = false;
      let producedOutput = false;
      try {
        send(controller, { type: "credits", credits: initialCredits });
        send(controller, { type: "status", text: "Lendo dados atuais do site..." });
        const snapshot = await buildAdminSiteSnapshot(supabase, caller);

        const instructions = [
          "Você é a IA Oficial do Painel Admin da FarlandGames.",
          "Você tem um resumo compacto dos dados atuais do site abaixo (gamesIndex tem formato id|slug|title|category|status|preço) e ferramentas reais para ler qualquer tabela completa e criar, editar, publicar ou excluir itens no banco de dados.",
          "Regras importantes:",
          "- Quando pedirem para gerar um jogo ou uma nova tela, escreva HTML/CSS/JavaScript completo e use create_html_experience. Crie uma experiência independente em rascunho, não publique automaticamente. Informe que o Admin deve revisar e publicar no catálogo.",
          "- As experiências geradas são HTML autocontido e isolado, sem acesso a contas, cookies, serviços externos ou código do site. Não prometa editar a aplicação principal, criar domínios, sincronizar GitHub ou gerar créditos do provedor.",
          "- Responda no mesmo idioma do administrador (padrão: português).",
          "- Quando o administrador anexar arquivos (imagens, .html ou .mp4), use diretamente o `url` (para thumbnail_url, intro_background_url, preview_video_url ou source_url de jogos HTML) ou o `path` (para image_path de site_backgrounds).",
          "- Para criar um fundo do site, use manage_background com op='create' e o image_path do bucket site-backgrounds.",
          "- Para editar textos do site, consulte read_site_data(table='site_text_keys', search=...) ou read_site_data(table='site_texts') para achar a chave exata antes de chamar manage_site_text.",
          "- Para consultar conquistas, detalhes/URLs completos de um jogo, mensagens de chat ou usuários, use read_site_data ou manage_users_chat(op='search_users').",
          "- Só o Owner pode alterar cargos ou estilos de cargo; se caller.role não for 'owner', avise com clareza.",
          "- Após executar alterações, confirme objetivamente o que foi alterado.",
          "- Nunca invente IDs ou dados: use os IDs do snapshot ou chame read_site_data.",
          "",
          "RESUMO ATUAL DO SITE (JSON):",
          JSON.stringify(snapshot),
        ].join("\n");

        const chatMessages = formatChatMessages(instructions, body.messages);

        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          if (request.signal.aborted) break;
          send(controller, {
            type: "status",
            text: round === 0 ? "Analisando pedido..." : "Continuando...",
          });

          const orRes = await fetch(OPENROUTER_URL, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openRouterKey}`,
              "HTTP-Referer": siteUrl,
              "X-Title": "FarlandGames",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: OPENROUTER_MODEL,
              messages: chatMessages,
              ...(tools.length > 0 ? { tools, tool_choice: "auto" } : {}),
              stream: true,
            }),
            signal: request.signal,
          });

          if (!orRes.ok) {
            const errText = await orRes.text().catch(() => "");
            throw new Error(`OpenRouter erro ${orRes.status}${errText ? `: ${errText.slice(0, 240)}` : ""}`);
          }
          if (!orRes.body) throw new Error("A resposta do OpenRouter não veio em stream.");

          const reader = orRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let assistantText = "";
          const toolCallMap = new Map<
            number,
            { id: string; name: string; arguments: string }
          >();

          while (true) {
            const { done, value } = await reader.read();
            buffer += decoder.decode(value, { stream: !done });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (!payload || payload === "[DONE]") continue;

              let chunk: {
                choices?: Array<{
                  delta?: {
                    content?: string | null;
                    tool_calls?: Array<{
                      index?: number;
                      id?: string;
                      function?: { name?: string; arguments?: string };
                    }>;
                  };
                }>;
              };
              try {
                chunk = JSON.parse(payload);
              } catch {
                continue;
              }

              const delta = chunk.choices?.[0]?.delta;
              if (!delta) continue;

              if (typeof delta.content === "string" && delta.content.length > 0) {
                producedOutput = true;
                assistantText += delta.content;
                send(controller, { type: "delta", text: delta.content });
              }

              if (Array.isArray(delta.tool_calls)) {
                for (const tc of delta.tool_calls) {
                  const idx = tc.index ?? 0;
                  const existing = toolCallMap.get(idx) ?? {
                    id: tc.id || `call_${idx}`,
                    name: "",
                    arguments: "",
                  };
                  if (tc.id) existing.id = tc.id;
                  if (tc.function?.name) existing.name += tc.function.name;
                  if (tc.function?.arguments) existing.arguments += tc.function.arguments;
                  toolCallMap.set(idx, existing);
                }
              }
            }
            if (done) break;
          }

          const toolCalls = Array.from(toolCallMap.values()).filter((c) => c.name);
          if (toolCalls.length === 0) break;

          producedOutput = true;
          chatMessages.push({
            role: "assistant",
            content: assistantText || null,
            tool_calls: toolCalls.map((c) => ({
              id: c.id,
              type: "function",
              function: { name: c.name, arguments: c.arguments },
            })),
          });

          for (const call of toolCalls) {
            send(controller, { type: "status", text: `Executando ${call.name}...` });
            let parsedArgs: Record<string, unknown> = {};
            try {
              parsedArgs = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
            } catch {
              parsedArgs = {};
            }
            const res = await executeAdminTool(supabase, caller, call.name, parsedArgs);
            if (res.mutated) mutated = true;
            send(controller, {
              type: "action",
              action: { tool: call.name, label: res.label, ok: res.ok, summary: res.summary },
            });
            chatMessages.push({
              role: "tool",
              tool_call_id: call.id,
              content: JSON.stringify(res),
            });
          }
        }

        send(controller, { type: "done", mutated });
      } catch (err) {
        if (!producedOutput && !mutated) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            await supabaseAdmin.rpc("refund_admin_ai_credit", { _user_id: userId });
            send(controller, {
              type: "credits",
              credits: {
                ...initialCredits,
                used: Math.max(0, initialCredits.used - 1),
                remaining: Math.min(initialCredits.limit, initialCredits.remaining + 1),
              },
            });
          } catch (refundErr) {
            console.error("[admin-ai] credit refund failed", refundErr);
          }
        }
        if (request.signal.aborted) {
          send(controller, { type: "done", mutated });
        } else {
          console.error("[admin-ai]", err);
          const msg = err instanceof Error ? err.message : "Erro interno ao processar a solicitação.";
          send(controller, { type: "error", message: msg });
        }
      } finally {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {}
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      Connection: "keep-alive",
    },
  });
}
