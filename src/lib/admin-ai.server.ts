import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { streamResponse, GatewayError, type ResponsesInputItem } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { MAX_ADMIN_AI_ATTACHMENTS, MAX_ADMIN_AI_MESSAGES, type AdminAiCredits, type AdminAiMessage, type AdminAiSseEvent } from "./admin-ai-types";
import { buildAdminSiteSnapshot } from "./admin-ai-context.server";
import { ADMIN_AI_TOOLS, executeAdminTool } from "./admin-ai-tools.server";

const MAX_TOOL_ROUNDS = 8;

const requestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(4000),
    attachments: z.array(z.object({
      name: z.string().min(1).max(255),
      kind: z.enum(["background", "thumb", "intro_bg", "html", "video"]),
      mimeType: z.string().max(120),
      bucket: z.enum(["game-assets", "site-backgrounds"]),
      path: z.string().min(1).max(600),
      url: z.string().max(5000).nullable(),
    })).max(MAX_ADMIN_AI_ATTACHMENTS).optional(),
  })).min(1).max(MAX_ADMIN_AI_MESSAGES),
});

function createAuthedClient(url: string, key: string, token: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const h = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
        if (init?.headers) new Headers(init.headers).forEach((v, k) => h.set(k, v));
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function formatMessages(messages: AdminAiMessage[]): ResponsesInputItem[] {
  return messages.slice(-MAX_ADMIN_AI_MESSAGES).map((m) => {
    const attachNote = m.attachments?.length
      ? `\n\n[Arquivos enviados pelo admin prontos para usar:\n${m.attachments
          .slice(0, MAX_ADMIN_AI_ATTACHMENTS)
          .map((a) => `- nome="${a.name}" tipo="${a.kind}" bucket="${a.bucket}" path="${a.path}" url="${a.url ?? ""}"`)
          .join("\n")}]`
      : "";
    return {
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: `${String(m.content ?? "").slice(0, 4000)}${attachNote}`,
    };
  });
}

export async function handleAdminAiRequest(request: Request): Promise<Response> {
  const url = process.env["SUPABASE_URL"];
  const pubKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !pubKey) return Response.json({ error: "Backend indisponível." }, { status: 500 });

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
    if (!parsed.success) return Response.json({ error: "Mensagens ou anexos inválidos. Respeite os limites de tamanho e quantidade." }, { status: 400 });
    body = parsed.data;
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  const { data: creditRows, error: creditErr } = await supabase.rpc("consume_admin_ai_credit");
  const creditRow = creditRows?.[0];
  if (creditErr || !creditRow) {
    return Response.json({ error: creditErr?.message || "Não foi possível verificar seus créditos da IA Admin." }, { status: 403 });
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

  function gatewayErrorMessage(err: GatewayError): string {
    if (err.code === "payment_required") {
      return "Os créditos de IA do workspace acabaram. Recarregue os créditos do workspace para voltar a usar a IA Admin.";
    }
    if (err.code === "rate_limited") {
      return "Muitas solicitações agora. Aguarde alguns segundos e tente novamente.";
    }
    if (err.code === "permission_denied") {
      return "O acesso à IA foi bloqueado pelas permissões ou políticas do workspace.";
    }
    if (err.code === "request_rejected") {
      return "A solicitação foi recusada pelo serviço de IA. Limpe a conversa e tente novamente.";
    }
    if (err.code === "authentication_error" || err.code === "configuration_error") {
      return "A configuração do serviço de IA está indisponível no momento.";
    }
    return "A IA não conseguiu responder agora. Tente novamente em instantes.";
  }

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

        const input: ResponsesInputItem[] = formatMessages(body.messages);

        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          if (request.signal.aborted) break;
          send(controller, { type: "status", text: round === 0 ? "Analisando pedido..." : "Continuando..." });

          const gwStream = await streamResponse(
            {
              model: "openai/gpt-6-astra",
              instructions,
              input,
              tools: ADMIN_AI_TOOLS,
              tool_choice: "auto",
            },
            { signal: request.signal },
          );

          const toolCalls: Array<{ call_id: string; name: string; arguments: string }> = [];

          for await (const ev of gwStream) {
            if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") {
              producedOutput = true;
              send(controller, { type: "delta", text: ev.delta });
            } else if (ev.type === "response.output_item.done" && ev.item.type === "function_call") {
              producedOutput = true;
              toolCalls.push({
                call_id: ev.item.call_id,
                name: ev.item.name,
                arguments: ev.item.arguments,
              });
            }
          }

          if (toolCalls.length === 0) break;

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
            send(controller, { type: "action", action: { tool: call.name, label: res.label, ok: res.ok, summary: res.summary } });
            input.push({ type: "function_call", call_id: call.call_id, name: call.name, arguments: call.arguments });
            input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(res) });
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
        } else if (err instanceof GatewayError) {
          console.error("[admin-ai] gateway error", { code: err.code, httpStatus: err.httpStatus, ids: err.ids, message: err.message });
          send(controller, { type: "error", message: gatewayErrorMessage(err) });
        } else {
          console.error("[admin-ai]", err);
          send(controller, { type: "error", message: "Erro interno ao processar a solicitação." });
        }
      } finally {
        if (!closed) {
          closed = true;
          try { controller.close(); } catch {}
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