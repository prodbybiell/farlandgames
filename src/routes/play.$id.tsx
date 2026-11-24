import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/play/$id")({
  beforeLoad: async ({ params }) => {
    const { data } = await supabase.from("games").select("slug").eq("id", params.id).maybeSingle();
    if (data?.slug) throw redirect({ to: "/game/$slug", params: { slug: data.slug } });
    throw redirect({ to: "/home", search: {} });
  },
  head: () => ({ meta: [{ title: "Legacy Game Link — FarlandGames" }, { name: "description", content: "Open your FarlandGames game using its current link." }, { property: "og:title", content: "Legacy Game Link — FarlandGames" }, { property: "og:description", content: "Open your FarlandGames game using its current link." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => null,
});
