import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined; category?: string | undefined } => ({
    q: typeof s["q"] === "string" ? s["q"] : undefined,
    category: typeof s["category"] === "string" ? s["category"] : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/home", search });
  },
  head: () => ({ meta: [{ title: "FarlandGames — Browser Games" }, { name: "description", content: "Discover published browser games on FarlandGames." }, { property: "og:title", content: "FarlandGames — Browser Games" }, { property: "og:description", content: "Discover published browser games on FarlandGames." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => null,
});
