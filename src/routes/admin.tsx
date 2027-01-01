import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Copy, Crown, History, LayoutGrid, MessageSquareWarning, Pencil, Plus, Sparkles, Trash2, UserCog } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { CATEGORIES, catKey, slugify, type Game } from "@/lib/games";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubmissionReviews } from '@/components/SubmissionReviews';
import { SimulationBots } from "@/components/SimulationBots";
import { AdvertisingAdmin } from '@/components/AdvertisingAdmin';
import { GameSiteSearch } from '@/components/GameSiteSearch';
import { CommunityAdmin } from '@/components/CommunityAdmin';
import { FarcoinsAdmin } from '@/components/FarcoinsAdmin';
import { VisibilitySelect } from '@/components/VisibilitySelect';
import { visibilityFields, visibilityOf } from '@/lib/community';
import { BrandingAdmin } from '@/components/BrandingAdmin';
import { SiteNoticeAdmin } from '@/components/SiteNoticeAdmin';
import { BackgroundAdmin } from '@/components/BackgroundAdmin';
import { UserManagementAdmin } from '@/components/UserManagementAdmin';
import { ChatModerationAdmin } from '@/components/ChatModerationAdmin';
import { ActiveBansAdmin, ModerationHistoryAdmin } from '@/components/BansAndLogsAdmin';
import { RoleStylesAdmin } from '@/components/RoleStylesAdmin';
import { SiteTextsAdmin } from '@/components/SiteTextsAdmin';
import { FarpassAdmin } from '@/components/FarpassAdmin';
import { FestivalAdmin } from '@/components/FestivalAdmin';
import { RewardsAdmin } from '@/components/RewardsAdmin';
import { AdminAiChat } from '@/components/AdminAiChat';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { GAME_DEVICES, extractEmbedUrl, gameEmbedUrl, gameHtmlUrl, normalizeDevices } from '@/lib/game-links';
import { GameDetailsFields } from '@/components/GameDetailsFields';
import { blankGameDetails, gameDetailsFormFromRow, gameDetailsRow } from '@/lib/game-details';
import { GameFolderPicker } from '@/components/GameFolderPicker';
import { uploadGameFolder } from '@/lib/game-folder';

type AdminTab = "catalog" | "users" | "chat" | "bans" | "logs" | "roles" | "ai";
const VALID_TABS: AdminTab[] = ["catalog", "users", "chat", "bans", "logs", "roles", "ai"];

export const Route = createFileRoute("/admin")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { tab?: AdminTab; q?: string; siteQ?: string; page?: number } => {
    const raw = typeof s["tab"] === "string" ? s["tab"] : undefined;
    return { ...(raw && VALID_TABS.includes(raw as AdminTab) ? { tab: raw as AdminTab } : {}), ...(typeof s['q'] === 'string' ? { q: s['q'] } : {}), ...(typeof s['siteQ'] === 'string' ? { siteQ: s['siteQ'] } : {}), ...(Number.isFinite(Number(s['page'])) ? { page: Number(s['page']) } : {}) };
  },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: isStaff } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "mod" });
    if (!isStaff) throw redirect({ to: "/home", search: {} });
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Admin Panel — FarlandGames" },
      { name: "description", content: "Manage the FarlandGames catalog." },
      { property: "og:title", content: "Admin Panel — FarlandGames" },
      { property: "og:description", content: "Manage the FarlandGames catalog." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const LONG = 60 * 60 * 24 * 365 * 10;
async function upload(file: File, folder: string, contentType?: string) {
  const path = `${folder}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const { error } = await supabase.storage.from("game-assets").upload(path, file, { contentType: contentType ?? file.type, upsert: false });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("game-assets").createSignedUrl(path, LONG);
  if (e2) throw e2;
  return data.signedUrl;
}

const blank = { tab_title: "", title: "", slug: "", compatible_devices: [] as string[], author_name: "FarlandGames", description: "", ...blankGameDetails, thumbnail_url: "", source_type: "url", source_url: "", folder_path: null as string | null, folder_entry: null as string | null, redirect_url: "", published: true, pending_update: false, is_paid: false, price: "", show_play_button: true, preview_video_url: "", intro_background_url: "" };

function Admin() {
  const { t } = usePrefs();
  const { user, isAdmin, isOwner } = useAuth();
  const navigate = Route.useNavigate();
  const { tab, q = '', siteQ = '', page = 1 } = Route.useSearch();
  const currentPage = Math.max(1, Math.floor(page));
  const activeTab: AdminTab = tab
    ? ((tab === "catalog" || tab === "ai") && !isAdmin) || (tab === "roles" && !isOwner)
      ? "users"
      : tab
    : isAdmin
      ? "catalog"
      : "users";
  const qc = useQueryClient();
  const [form, setForm] = useState<typeof blank>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [thumbMode, setThumbMode] = useState<"file" | "url">("file");
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [folderFiles, setFolderFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [introFile, setIntroFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [embedGame, setEmbedGame] = useState<Game | null>(null);
  const [embedInput, setEmbedInput] = useState('');
  const games = useQuery({ queryKey: ["admin-games", q, currentPage], enabled: isAdmin && activeTab === "catalog", queryFn: async () => {
    let query = supabase.from('games').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id');
    if (q.trim()) query = query.ilike('title', `%${q.trim().replace(/[\\%_]/g, '\\$&')}%`);
    const offset = (currentPage - 1) * 20;
    let rows: Game[] = [];
    let count = 0;
    while (rows.length < 20) {
      const result = await query.range(offset + rows.length, offset + 19);
      if (result.error) throw result.error;
      count = result.count ?? 0;
      rows = [...rows, ...(result.data ?? [])];
      if (!result.data?.length || offset + rows.length >= count) break;
    }
    return { rows, count };
  }});

  const set = <K extends keyof typeof blank>(k: K, v: (typeof blank)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(blank); setEditId(null); setThumbFile(null); setHtmlFile(null); setFolderFiles([]); setVideoFile(null); setIntroFile(null); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { slug: chosenSlug, ...fields } = form;
      const row = { ...fields, ...gameDetailsRow(form), compatible_devices: normalizeDevices(form.compatible_devices), price: form.is_paid && form.price !== "" ? Number(form.price) : null, thumbnail_url: form.thumbnail_url || null, redirect_url: form.redirect_url.trim() || null, preview_video_url: form.preview_video_url.trim() || null, intro_background_url: form.intro_background_url.trim() || null, ...(!editId || isOwner ? { slug: slugify(chosenSlug || form.title) } : {}) };
      if (thumbMode === "file" && thumbFile) row.thumbnail_url = await upload(thumbFile, "thumbs");
      if (videoFile) row.preview_video_url = await upload(videoFile, "videos", "video/mp4");
      if (introFile) row.intro_background_url = await upload(introFile, "thumbs");
      if (form.source_type === "html" && htmlFile) row.source_url = await upload(htmlFile, "html", "text/html");
      if (form.source_type === 'folder' && folderFiles.length) {
        if (!user) throw new Error(t('login'));
        const folder = await uploadGameFolder(folderFiles, user.id);
        row.folder_path = folder.folderPath; row.folder_entry = folder.entry; row.source_url = folder.sourceUrl;
      }
      if (form.source_type !== 'folder') { row.folder_path = null; row.folder_entry = null; }
      if (!row.source_url) throw new Error(form.source_type === "html" ? t("htmlFile") : form.source_type === 'folder' ? t('gameFolder') : t("gameUrl"));
      let { error } = editId ? await supabase.from("games").update({ ...row, updated_at: new Date().toISOString() }).eq("id", editId) : await supabase.from("games").insert({ ...row, slug: slugify(chosenSlug || form.title) });
      if (error?.code === '23505') throw new Error('Este nome de link já está em uso. Escolha outro nome.');
      if (error) throw error;
      toast.success(t("saved"));
      reset();
      qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    }
    setBusy(false);
  };

  const startEdit = (g: Game) => {
    setEditId(g.id);
    setForm({ tab_title: g.tab_title ?? "", title: g.title, slug: g.slug, compatible_devices: g.compatible_devices, author_name: g.author_name, description: g.description, ...gameDetailsFormFromRow(g), thumbnail_url: g.thumbnail_url ?? "", source_type: g.source_type, source_url: g.source_url, folder_path: g.folder_path, folder_entry: g.folder_entry, redirect_url: g.redirect_url ?? "", published: g.published, pending_update: g.pending_update, is_paid: g.is_paid, price: g.price === null ? "" : String(g.price), show_play_button: g.show_play_button, preview_video_url: g.preview_video_url ?? "", intro_background_url: g.intro_background_url ?? "" });
    setVideoFile(null); setIntroFile(null); setThumbFile(null); setHtmlFile(null); setFolderFiles([]);
    setThumbMode("url");
    document.getElementById('game-form')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  const remove = async (id: string) => {
    if (!confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("games").delete().eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries();
  };

  const setTab = (next: AdminTab) => navigate({ search: { tab: next }, replace: true });
  const copy = async (value: string) => { try { await navigator.clipboard.writeText(value); toast.success('Link copiado'); } catch { toast.error('Não foi possível copiar. Selecione o link e copie manualmente.'); } };

  return (
    <div className="space-y-8">
      <nav className="flex flex-wrap gap-2 border-b pb-4" aria-label={t("admin")}>
        {isAdmin && (
          <Button size="sm" variant={activeTab === "catalog" ? "default" : "outline"} onClick={() => setTab("catalog")}>
            <LayoutGrid className="h-4 w-4" />{t("catalogAdmin")}
          </Button>
        )}
        {isAdmin && (
          <Button size="sm" variant={activeTab === "ai" ? "default" : "outline"} onClick={() => setTab("ai")}>
            <Sparkles className="h-4 w-4" />{t("adminAi")}
          </Button>
        )}
        <Button size="sm" variant={activeTab === "users" ? "default" : "outline"} onClick={() => setTab("users")}>
          <UserCog className="h-4 w-4" />{t("userManagement")}
        </Button>
        <Button size="sm" variant={activeTab === "chat" ? "default" : "outline"} onClick={() => setTab("chat")}>
          <MessageSquareWarning className="h-4 w-4" />{t("chatModeration")}
        </Button>
        <Button size="sm" variant={activeTab === "bans" ? "default" : "outline"} onClick={() => setTab("bans")}>
          <Ban className="h-4 w-4" />{t("activeBans")}
        </Button>
        <Button size="sm" variant={activeTab === "logs" ? "default" : "outline"} onClick={() => setTab("logs")}>
          <History className="h-4 w-4" />{t("moderationHistory")}
        </Button>
        {isOwner && (
          <Button size="sm" variant={activeTab === "roles" ? "default" : "outline"} onClick={() => setTab("roles")}>
            <Crown className="h-4 w-4" />{t("roleManagement")}
          </Button>
        )}
      </nav>

      {activeTab === "ai" && isAdmin && <AdminAiChat />}
      {activeTab === "users" && <UserManagementAdmin />}
      {activeTab === "chat" && <ChatModerationAdmin />}
      {activeTab === "bans" && <ActiveBansAdmin />}
      {activeTab === "logs" && <ModerationHistoryAdmin />}
      {activeTab === "roles" && isOwner && <RoleStylesAdmin />}

      {activeTab === "catalog" && isAdmin && (
      <div className="space-y-10">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5">
        <div><h2 className="text-xl font-bold">Catálogo de jogos</h2><p className="text-sm text-muted-foreground">Adicione um jogo ou encontre um catálogo externo autorizado.</p></div>
        <Button onClick={() => { reset(); document.getElementById('game-form')?.scrollIntoView({ behavior: 'smooth' }); }}><Plus />Adicionar jogo</Button>
      </section>
      <GameSiteSearch query={siteQ} onQueryChange={value => void navigate({ search: { tab: 'catalog', q, siteQ: value, page: 1 }, replace: true })} />
      <BrandingAdmin />
      <SiteNoticeAdmin />
      <BackgroundAdmin />
      <SiteTextsAdmin />
      <FarcoinsAdmin />
      <FestivalAdmin />
      <FarpassAdmin />
      <RewardsAdmin />
      <CommunityAdmin />
      <AdvertisingAdmin /><SimulationBots />
      <SubmissionReviews />
      <form id="game-form" onSubmit={save} className="space-y-5 rounded-2xl bg-card p-6 ring-1 ring-border">
        <h1 className="text-2xl font-bold">{editId ? t("editGame") : t("addGame")}</h1>
        <div className="space-y-1"><Label htmlFor="game-title">{t("title")}</Label><Input id="game-title" required value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="game-slug">Nome do link do jogo</Label><Input id="game-slug" disabled={!isOwner} placeholder="nome-do-jogo" value={form.slug} onChange={e => set('slug', e.target.value)} /><p className="break-all text-xs text-muted-foreground">{gameHtmlUrl(form.slug || slugify(form.title))}</p><p className="text-xs text-muted-foreground">Apenas Owners podem escolher ou alterar o nome. Para outros administradores, é gerado automaticamente.</p></div>
        <div className="space-y-2"><Label htmlFor="game-tab-title">Título da aba do jogo (nome e emoji)</Label><Input id="game-tab-title" maxLength={160} placeholder={`${form.title || "GameName"} 🎮 - Play now on FarlandGames`} value={form.tab_title} onChange={e => set("tab_title",e.target.value)} /></div>
        <fieldset className="space-y-3"><legend className="text-sm font-medium">Compatibilidade do jogo</legend><div className="flex flex-wrap gap-4">{GAME_DEVICES.map(device => <Label key={device} className="flex items-center gap-2"><Checkbox checked={form.compatible_devices.includes(device)} onCheckedChange={checked => set('compatible_devices', checked ? [...form.compatible_devices, device] : form.compatible_devices.filter(d => d !== device))} />{device}</Label>)}</div><p className="text-xs text-muted-foreground">Marque apenas os dispositivos testados. Esta indicação não adapta o jogo automaticamente.</p></fieldset>
        <div className="space-y-1"><Label htmlFor="admin-author">{t('authorName')}</Label><Input id="admin-author" required maxLength={80} value={form.author_name} onChange={e => set('author_name', e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="admin-description">{t("description")}</Label><Textarea id="admin-description" rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
        <GameDetailsFields idPrefix="admin-game" value={form} onChange={(details) => setForm((current) => ({ ...current, ...details }))} />

        <div className="space-y-2">
          <Label>{t("thumbnail")}</Label>
          <Tabs value={thumbMode} onValueChange={(v) => setThumbMode(v as "file" | "url")}>
            <TabsList><TabsTrigger value="file">{t("uploadFile")}</TabsTrigger><TabsTrigger value="url">{t("imageUrl")}</TabsTrigger></TabsList>
          </Tabs>
          {thumbMode === "file" ? <Input type="file" accept="image/*" onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)} /> : <Input type="url" placeholder="https://..." value={form.thumbnail_url} onChange={(e) => set("thumbnail_url", e.target.value)} />}
        </div>

        <div className="space-y-2">
          <Label>{t("sourceType")}</Label>
          <div className="space-y-2 rounded-lg border p-3"><Label htmlFor="original-embed">Link embed original ou código iframe</Label><Textarea id="original-embed" placeholder="Cole o link fornecido pelo site original ou o código iframe" value={embedInput} onChange={e => setEmbedInput(e.target.value)} /><Button type="button" variant="outline" onClick={() => { const url = extractEmbedUrl(embedInput); if (!url) { toast.error('Cole um link http/https ou um iframe com src válido.'); return; } set('source_type', 'url'); set('source_url', url); toast.success('Link embed aplicado ao jogo'); }}>Usar link embed</Button><p className="text-xs text-muted-foreground">Use um endereço autorizado pelo site original. Alguns sites não permitem incorporar seus jogos.</p></div>
          <Tabs value={form.source_type} onValueChange={(v) => set("source_type", v)}>
            <TabsList className="max-w-full flex-wrap"><TabsTrigger value="url">{t("external")}</TabsTrigger><TabsTrigger value="html">{t("htmlFile")}</TabsTrigger><TabsTrigger value="folder">{t('gameFolder')}</TabsTrigger></TabsList>
          </Tabs>
          {form.source_type === "url" ? (
            <Input type="url" required placeholder="https://..." value={form.source_url} onChange={(e) => set("source_url", e.target.value)} />
          ) : form.source_type === 'html' ? (
            <Input aria-label={t('htmlFile')} type="file" accept=".html,text/html" onChange={(e) => setHtmlFile(e.target.files?.[0] ?? null)} />
          ) : <GameFolderPicker id="admin-game-folder" files={folderFiles} onChange={setFolderFiles} hasExistingFolder={!!form.folder_path} />}
        </div>

        <div className="space-y-1">
          <Label>{t("redirectUrl")}</Label>
          <Input type="url" placeholder="https://..." value={form.redirect_url} onChange={(e) => set("redirect_url", e.target.value)} />
          <p className="text-xs text-muted-foreground">{t("redirectHint")}</p>
        </div>

        <div className="flex items-center gap-2"><Switch id="game-play-screen" checked={form.show_play_button} onCheckedChange={v => set('show_play_button', v)} /><Label htmlFor="game-play-screen">{t('showPlayButton')}</Label></div>
        {form.show_play_button && <div className="space-y-4"><div className="space-y-1"><Label htmlFor="game-intro-background">Fundo da apresentação (URL)</Label><Input id="game-intro-background" type="url" value={form.intro_background_url} onChange={e=>{set('intro_background_url',e.target.value);setIntroFile(null);}} /></div><div className="space-y-1"><Label htmlFor="game-intro-file">Enviar fundo da apresentação</Label><Input id="game-intro-file" type="file" accept="image/*" onChange={e=>setIntroFile(e.target.files?.[0]??null)}/></div><div className="space-y-1"><Label htmlFor="game-preview-video">Trailer (YouTube ou MP4)</Label><Input id="game-preview-video" type="url" value={form.preview_video_url} onChange={e => {set('preview_video_url', e.target.value);setVideoFile(null);}} /></div><div className="space-y-1"><Label htmlFor="game-preview-file">Enviar trailer MP4</Label><Input id="game-preview-file" type="file" accept="video/mp4,.mp4" onChange={e=>setVideoFile(e.target.files?.[0]??null)}/></div></div>}
        <VisibilitySelect id="game-visibility" value={visibilityOf(form)} onChange={v => setForm(f => ({ ...f, ...visibilityFields(v) }))} />
        <div className="space-y-3"><div className="flex items-center gap-2"><Switch id="game-paid" checked={form.is_paid} onCheckedChange={v => set("is_paid", v)} /><Label htmlFor="game-paid">{t("paidGame")}</Label></div>{form.is_paid && <div className="space-y-1"><Label htmlFor="game-price">{t("price")}</Label><Input id="game-price" type="number" min="0" step="0.01" value={form.price} onChange={e => set("price", e.target.value)} /></div>}</div>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>{busy ? t("loading") : t("save")}</Button>
          {editId && <Button type="button" variant="outline" onClick={reset}>{t("cancel")}</Button>}
        </div>
      </form>

      <section id="game-list">
        <h2 className="mb-4 text-xl font-bold">{t("existing")}</h2>
        <Input aria-label="Pesquisar jogos" placeholder="Pesquisar jogos por nome" className="mb-4" value={q} onChange={e => void navigate({ search: { tab: 'catalog', q: e.target.value, siteQ, page: 1 }, replace: true, resetScroll: false })} />
        {games.isError && <p role="alert">Não foi possível carregar os jogos. <Button variant="outline" onClick={() => void games.refetch()}>Tentar novamente</Button></p>}
        {games.isPending ? <p>{t('loading')}</p> : !games.data?.rows.length ? <p className="text-muted-foreground">{q ? 'Nenhum jogo encontrado.' : t("noGamesAdmin")}</p> : (
          <div className="divide-y rounded-2xl bg-card ring-1 ring-border">
            {games.data.rows.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-4 p-3">
                <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">{g.thumbnail_url && <img src={g.thumbnail_url} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{g.title}</p>
                  <p className="text-xs text-muted-foreground">{t(catKey(g.category))} · {g.source_type.toUpperCase()} · {g.pending_update ? t("awaitingUpdate") : g.published ? t("published") : t("hiddenDraft")} {g.is_paid ? ` · ${t("paidGame")}` : ""}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEmbedGame(g)}><Copy />Ver links embed</Button>
                <Button size="sm" variant="outline" onClick={() => startEdit(g)}><Pencil />{t("edit")}</Button>
                <Button size="sm" variant="destructive" onClick={() => remove(g.id)}><Trash2 />{t("delete")}</Button>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 flex items-center gap-3"><Button variant="outline" disabled={currentPage === 1} onClick={() => void navigate({ search: { tab: 'catalog', q, page: currentPage - 1 } })}>Anterior</Button><span className="text-sm">Página {currentPage} · {games.data?.count ?? 0} jogos</span><Button variant="outline" disabled={currentPage * 20 >= (games.data?.count ?? 0)} onClick={() => void navigate({ search: { tab: 'catalog', q, page: currentPage + 1 } })}>Próxima</Button></div>
      </section>
      <Dialog open={!!embedGame} onOpenChange={open => { if (!open) setEmbedGame(null); }}><DialogContent><DialogHeader><DialogTitle>Links embed · {embedGame?.title}</DialogTitle></DialogHeader>{embedGame && <div className="space-y-4">
        <Label htmlFor="published-game-link">Link FarlandGames em tela inteira</Label><Input id="published-game-link" readOnly value={gameHtmlUrl(embedGame.slug)} /><Button onClick={() => void copy(gameHtmlUrl(embedGame.slug))}><Copy />Copiar link /html</Button>
        {!embedGame.published && <p className="text-sm text-muted-foreground">O link só estará disponível ao público quando o jogo for publicado.</p>}
        <Label htmlFor="embed-game-link">Link embed FarlandGames</Label><Input id="embed-game-link" readOnly value={gameEmbedUrl(embedGame.slug)} /><Button variant="outline" onClick={() => void copy(gameEmbedUrl(embedGame.slug))}><Copy />Copiar link /embed</Button>
        <Label htmlFor="source-game-link">Link do site original</Label><Input id="source-game-link" readOnly value={embedGame.source_url} /><Button variant="outline" onClick={() => void copy(embedGame.source_url)}>Copiar link original</Button>
        <Label htmlFor="game-iframe-code">Código para incorporar</Label><Textarea id="game-iframe-code" readOnly value={`<iframe src="${gameEmbedUrl(embedGame.slug)}" width="960" height="540" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>`} /><Button variant="outline" onClick={() => void copy(`<iframe src="${gameEmbedUrl(embedGame.slug)}" width="960" height="540" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>`)}>Copiar código iframe</Button>
        <p className="text-xs text-muted-foreground">O iframe usa o endereço /embed do FarlandGames. A origem de jogos externos continua visível nas ferramentas de rede do navegador.</p>
      </div>}</DialogContent></Dialog>
      </div>
      )}
    </div>
  );
}
