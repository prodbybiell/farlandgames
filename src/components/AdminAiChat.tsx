import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, FileUp, Paperclip, Send, Sparkles, Square, Trash2, User, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import {
  MAX_ADMIN_AI_ATTACHMENTS,
  MAX_ADMIN_AI_MESSAGES,
  classifyAdminUpload,
  type AdminAiCredits,
  type AdminAiAttachment,
  type AdminAiMessage,
  type AdminAiSseEvent,
  type UploadTarget,
} from "@/lib/admin-ai-types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const LONG_SIGNED_URL = 60 * 60 * 24 * 365 * 10;
const OPENROUTER_KEY_STORAGE = "farland_openrouter_key";
const TARGETS: { value: UploadTarget; label: string }[] = [
  { value: "auto", label: "Detetar automaticamente" },
  { value: "background", label: "Fundo do site" },
  { value: "thumb", label: "Capa de jogo" },
  { value: "intro_bg", label: "Fundo da apresentação" },
  { value: "html", label: "Jogo HTML" },
  { value: "video", label: "Trailer MP4" },
];

async function uploadAttachments(files: File[], target: UploadTarget): Promise<AdminAiAttachment[]> {
  const uploaded: { bucket: "game-assets" | "site-backgrounds"; path: string }[] = [];
  try {
    const result: AdminAiAttachment[] = [];
    for (const file of files) {
      const plan = classifyAdminUpload(file, target);
      if (!plan.ok) throw new Error(`${file.name}: ${plan.error}`);
      const path = plan.folder
        ? `${plan.folder}/${crypto.randomUUID()}-${plan.safeName}`
        : `${crypto.randomUUID()}/${plan.safeName}`;
      const { error } = await supabase.storage.from(plan.bucket).upload(path, file, {
        contentType: plan.contentType,
        upsert: false,
      });
      if (error) throw error;
      uploaded.push({ bucket: plan.bucket, path });
      let url: string | null = null;
      if (plan.bucket === "game-assets") {
        const signed = await supabase.storage.from(plan.bucket).createSignedUrl(path, LONG_SIGNED_URL);
        if (signed.error) throw signed.error;
        url = signed.data.signedUrl;
      }
      result.push({ name: file.name, kind: plan.kind, mimeType: plan.contentType, bucket: plan.bucket, path, url });
    }
    return result;
  } catch (error) {
    await Promise.all(uploaded.map((item) => supabase.storage.from(item.bucket).remove([item.path])));
    throw error;
  }
}

function parseEventBlock(block: string): AdminAiSseEvent | null {
  const data = block.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
  if (!data) return null;
  try {
    return JSON.parse(data) as AdminAiSseEvent;
  } catch {
    return null;
  }
}

export function AdminAiChat() {
  const { t } = usePrefs();
  const { user } = useAuth();
  const qc = useQueryClient();
  const creditsQuery = useQuery({
    queryKey: ["admin-ai-credits", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<AdminAiCredits | null> => {
      const { data, error } = await supabase.rpc("get_my_admin_ai_credits");
      if (error) throw error;
      const row = data?.[0];
      return row ? { used: row.credits_used, limit: row.credit_limit, remaining: row.remaining, isOwner: row.is_owner } : null;
    },
  });
  const credits = creditsQuery.data;
  const exhausted = credits !== undefined && credits !== null && credits.remaining <= 0;
  const [messages, setMessages] = useState<AdminAiMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(OPENROUTER_KEY_STORAGE) ?? "";
    } catch {
      return "";
    }
  });
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<UploadTarget>("auto");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const updateApiKey = (value: string) => {
    setApiKey(value);
    try {
      if (value.trim()) {
        localStorage.setItem(OPENROUTER_KEY_STORAGE, value.trim());
      } else {
        localStorage.removeItem(OPENROUTER_KEY_STORAGE);
      }
    } catch {}
  };

  const updateLastAssistant = (update: (message: AdminAiMessage) => AdminAiMessage) => {
    setMessages((current) => current.map((message, index) => index === current.length - 1 && message.role === "assistant" ? update(message) : message));
  };

  const dropEmptyTrailingAssistant = () => {
    setMessages((current) => {
      const last = current[current.length - 1];
      if (last?.role === "assistant" && !last.content.trim() && !last.actions?.length) {
        return current.slice(0, -1);
      }
      return current;
    });
  };

  const send = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const content = prompt.trim();
    if (busy || exhausted || (!content && files.length === 0)) return;
    setBusy(true);
    setError("");
    setStatus(files.length ? "Enviando arquivos..." : "Preparando pedido...");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const attachments = files.length ? await uploadAttachments(files, target) : [];
      const userMessage: AdminAiMessage = { role: "user", content: content || "Use estes arquivos no site.", attachments };
      const cleanHistory = messages.filter((m) => m.role === "user" || m.content.trim().length > 0);
      const requestMessages = [...cleanHistory, userMessage].slice(-MAX_ADMIN_AI_MESSAGES).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
        ...(m.attachments?.length ? { attachments: m.attachments.slice(0, MAX_ADMIN_AI_ATTACHMENTS) } : {}),
      }));
      setMessages([...cleanHistory, userMessage, { role: "assistant", content: "" }]);
      setPrompt("");
      setFiles([]);
      if (fileRef.current) fileRef.current.value = "";

      let { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.expires_at && sessionData.session.expires_at * 1000 < Date.now() + 30_000) {
        const refreshed = await supabase.auth.refreshSession();
        if (refreshed.data.session) sessionData = { session: refreshed.data.session };
      }
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Inicie sessão novamente para usar a IA Admin.");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };
      if (apiKey.trim()) {
        headers["x-openrouter-api-key"] = apiKey.trim();
      }

      const response = await fetch("/api/admin-ai", {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: requestMessages }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string; credits?: AdminAiCredits } | null;
        if (body?.credits && user) qc.setQueryData(["admin-ai-credits", user.id], body.credits);
        throw new Error(body?.error || `A IA respondeu com erro ${response.status}.`);
      }
      if (!response.body) throw new Error("A resposta da IA não pôde ser lida.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const consume = (eventData: AdminAiSseEvent) => {
        if (eventData.type === "status") setStatus(eventData.text);
        if (eventData.type === "credits" && user) qc.setQueryData(["admin-ai-credits", user.id], eventData.credits);
        if (eventData.type === "delta") updateLastAssistant((message) => ({ ...message, content: message.content + eventData.text }));
        if (eventData.type === "action") updateLastAssistant((message) => ({ ...message, actions: [...(message.actions ?? []), eventData.action] }));
        if (eventData.type === "error") {
          dropEmptyTrailingAssistant();
          setError(eventData.message);
        }
        if (eventData.type === "done") {
          setStatus("");
          void qc.invalidateQueries({ queryKey: ["admin-ai-credits"] });
          if (eventData.mutated) void qc.invalidateQueries();
        }
      };
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";
        for (const block of blocks) {
          const parsed = parseEventBlock(block);
          if (parsed) consume(parsed);
        }
        if (done) break;
      }
      const finalEvent = parseEventBlock(buffer);
      if (finalEvent) consume(finalEvent);
      setStatus("");
    } catch (caught) {
      if (controller.signal.aborted) {
        updateLastAssistant((message) => ({ ...message, content: message.content || "Resposta interrompida." }));
      } else {
        dropEmptyTrailingAssistant();
        const message = caught instanceof Error ? caught.message : "Não foi possível concluir o pedido.";
        setError(message);
        toast.error(message);
      }
      setStatus("");
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border bg-card ring-1 ring-border">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b bg-muted/30 p-5">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Sparkles className="h-6 w-6 text-primary" />{t("adminAi")}</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">{t("adminAiIntro")}</p>
          <p className="text-xs text-muted-foreground">Quota interna mensal: Owner 500, Admin 20. Renova no dia 1 em UTC, sem acumular. Não representa créditos Lovable nem saldo do provedor de IA.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {credits && (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tabular-nums ${exhausted ? "border-destructive/50 bg-destructive/10 text-destructive" : "bg-background text-foreground"}`}>
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {credits.remaining} / {credits.limit} créditos ({credits.isOwner ? "Owner" : "Admin"})
            </span>
          )}
          <Button type="button" variant="outline" size="sm" disabled={busy || messages.length === 0} onClick={() => { setMessages([]); setError(""); }}>
            <Trash2 className="h-4 w-4" />{t("adminAiClear")}
          </Button>
        </div>
      </header>

      <div ref={scrollRef} className="max-h-[34rem] min-h-72 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {messages.length === 0 && (
          <div className="mx-auto max-w-2xl py-8 text-center">
            <Bot className="mx-auto mb-4 h-12 w-12 text-primary" />
            <h2 className="font-semibold">O que quer alterar na FarlandGames?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Exemplos: “liste os jogos ocultos”, “publique esta imagem como fundo” ou “crie um jogo com o HTML e a capa anexados”.</p>
          </div>
        )}
        {messages.map((message, index) => (
          <article key={index} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            {message.role === "assistant" && <div className="mt-1 shrink-0 rounded-full bg-primary/10 p-2"><Bot className="h-4 w-4 text-primary" /></div>}
            <div className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/50"}`}>
              <p className="whitespace-pre-wrap break-words text-sm">{message.content || (message.role === "assistant" && busy ? "…" : "")}</p>
              {!!message.attachments?.length && <div className="mt-3 flex flex-wrap gap-2">{message.attachments.map((file) => <span key={file.path} className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs"><Paperclip className="h-3 w-3" />{file.name}</span>)}</div>}
              {!!message.actions?.length && <div className="mt-3 space-y-2 border-t pt-3">{message.actions.map((action, actionIndex) => <div key={`${action.tool}-${actionIndex}`} className="flex items-start gap-2 text-xs">{action.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}<span><strong>{action.label}:</strong> {action.summary}</span></div>)}</div>}
            </div>
            {message.role === "user" && <div className="mt-1 shrink-0 rounded-full bg-muted p-2"><User className="h-4 w-4" /></div>}
          </article>
        ))}
        {status && <p className="flex items-center gap-2 text-sm text-muted-foreground"><span className="h-2 w-2 animate-pulse rounded-full bg-primary" />{status}</p>}
        {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      </div>

      <form onSubmit={send} className="space-y-3 border-t p-4 sm:p-5">
        <div className="space-y-1">
          <Label htmlFor="openrouter-key">Chave API OpenRouter (guardada apenas neste navegador)</Label>
          <div className="flex gap-2">
            <input
              id="openrouter-key"
              type="password"
              value={apiKey}
              disabled={busy}
              placeholder="sk-or-v1-..."
              onChange={(event) => updateApiKey(event.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            />
            {apiKey && (
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => updateApiKey("")}>
                Limpar
              </Button>
            )}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="space-y-1"><Label htmlFor="admin-ai-target">Destino dos anexos</Label><select id="admin-ai-target" value={target} disabled={busy} onChange={(event) => setTarget(event.target.value as UploadTarget)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">{TARGETS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
          <div>
            <input ref={fileRef} id="admin-ai-files" type="file" multiple disabled={busy} accept="image/png,image/jpeg,image/webp,image/gif,image/avif,.html,.htm,text/html,video/mp4,.mp4" className="hidden" onChange={(event) => { const selected = Array.from(event.target.files ?? []); if (selected.length > MAX_ADMIN_AI_ATTACHMENTS) { toast.error(`Envie no máximo ${MAX_ADMIN_AI_ATTACHMENTS} arquivos por mensagem.`); event.target.value = ""; return; } setFiles(selected); }} />
            <Label htmlFor="admin-ai-files" className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border bg-background px-4 text-sm font-medium ${busy ? "pointer-events-none opacity-50" : ""}`}><FileUp className="h-4 w-4" />Anexar arquivos</Label>
          </div>
        </div>
        {files.length > 0 && <div className="flex flex-wrap gap-2">{files.map((file) => <span key={`${file.name}-${file.size}`} className="rounded-md bg-muted px-2 py-1 text-xs">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span>)}</div>}
        <div className="flex items-end gap-2">
          <Textarea aria-label={t("adminAiPlaceholder")} placeholder={exhausted ? "Seus créditos da IA Admin acabaram." : t("adminAiPlaceholder")} value={prompt} disabled={busy || exhausted} maxLength={4000} rows={2} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} />
          {busy ? <Button type="button" variant="destructive" className="shrink-0" onClick={() => abortRef.current?.abort()}><Square className="h-4 w-4" />{t("adminAiStop")}</Button> : <Button type="submit" className="shrink-0" disabled={exhausted || (!prompt.trim() && files.length === 0)}><Send className="h-4 w-4" />Enviar</Button>}
        </div>
        {exhausted && <p role="status" className="text-xs font-medium text-destructive">Limite de créditos atingido ({credits?.used}/{credits?.limit}). Owners têm 500 créditos/mês e Admins têm 20. A quota renova no dia 1 em UTC.</p>}
        <p className="text-xs text-muted-foreground">Cria jogos e telas HTML isolados como rascunhos no catálogo para você revisar antes de publicar. Não altera o código principal do site. Usa OpenRouter, com cobrança do seu provedor. Até 5 arquivos: imagens, HTML ou MP4. As alterações feitas pela IA aparecem em cada resposta.</p>
      </form>
    </section>
  );
}
