import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Log in — FarlandGames" },
      { name: "description", content: "Log in or create your FarlandGames account." },
      { property: "og:title", content: "Log in — FarlandGames" },
      { property: "og:description", content: "Log in or create your FarlandGames account." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error(error.message); else navigate({ to: "/home", search: {} });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      if (error) toast.error(error.message);
      else if (data.session) navigate({ to: "/home", search: {} });
      else toast.success(t("checkEmail"));
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-card p-8 ring-1 ring-border">
      <h1 className="mb-6 text-2xl font-bold">{mode === "login" ? t("login") : t("signup")}</h1>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1"><Label htmlFor="em">{t("email")}</Label><Input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="pw">{t("password")}</Label><Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={busy}>{mode === "login" ? t("login") : t("signup")}</Button>
      </form>
      <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 text-sm text-cyan hover:underline">
        {mode === "login" ? t("noAccount") : t("haveAccount")}
      </button>
    </div>
  );
}
