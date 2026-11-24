import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { catKey, type Game } from "@/lib/games";
import { Button } from "@/components/ui/button";

const SITE = "https://farlandgames.lovable.app";

export const embedCode = (g: Pick<Game, "slug" | "title">) =>
  `<iframe src="${SITE}/embed/${g.slug}" title="${g.title.replace(/"/g, "&quot;")}" width="960" height="540" style="border:0;max-width:100%;aspect-ratio:16/9" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>`;

const htmlFile = (g: Game) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${g.title} — FarlandGames</title>
<style>html,body{margin:0;height:100%;background:#0F111A}iframe{display:block;width:100%;height:100%;border:0}</style>
</head>
<body>
<iframe src="${SITE}/embed/${g.slug}" title="${g.title.replace(/"/g, "&quot;")}" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>
</body>
</html>
`;

export const Route = createFileRoute("/embed-html")({
  head: () => ({
    meta: [
      { title: "Embed Games on Your Site — FarlandGames" },
      { name: "description", content: "Copy embed codes or download HTML files to add FarlandGames games to your own website." },
      { property: "og:title", content: "Embed Games on Your Site — FarlandGames" },
      { property: "og:description", content: "Copy embed codes or download HTML files to add FarlandGames games to your own website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmbedHtml,
});

function EmbedHtml() {
  const { t } = usePrefs();
  const { data: games = [], isLoading } = useQuery({
    queryKey: ["games", "embed-list"],
    queryFn: async () => (await supabase.from("games").select("*").eq("published", true).order("created_at", { ascending: false })).data ?? [],
  });
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast.success(t("copiedText")));
  const download = (g: Game) => {
    const url = URL.createObjectURL(new Blob([htmlFile(g)], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${g.slug}.html`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-extrabold">{t("embedTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("embedIntro")}</p>
      {isLoading ? <p className="mt-6 text-muted-foreground">{t("loading")}</p> : games.length === 0 ? (
        <p className="mt-10 rounded-xl bg-card p-10 text-center text-muted-foreground ring-1 ring-border">{t("noEmbed")}</p>
      ) : (
        <div className="mt-6 space-y-4">
          {games.map((g) => {
            const link = `${SITE}/game/${g.slug}`;
            const code = embedCode(g);
            return (
              <div key={g.id} className="flex flex-col gap-4 rounded-xl bg-card p-4 ring-1 ring-border sm:flex-row">
                <img src={g.thumbnail_url ?? ""} alt={g.title} className="aspect-video w-full rounded-lg object-cover sm:w-48" />
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <h2 className="text-lg font-bold">{g.title}</h2>
                    <span className="text-xs text-muted-foreground">{t(catKey(g.category))}</span>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t("gameLink")}</p>
                    <div className="flex gap-2">
                      <input readOnly value={link} className="min-w-0 flex-1 rounded-md bg-background px-3 py-2 text-sm ring-1 ring-border" onFocus={(e) => e.target.select()} />
                      <Button size="sm" variant="outline" onClick={() => copy(link)}><Copy />{t("copyText")}</Button>
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t("embedCode")}</p>
                    <textarea readOnly value={code} rows={3} className="w-full rounded-md bg-background p-2 font-mono text-xs ring-1 ring-border" onFocus={(e) => e.target.select()} />
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => copy(code)}><Copy />{t("copyText")}</Button>
                      <Button size="sm" variant="outline" onClick={() => download(g)}><Download />{t("downloadHtml")}</Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
