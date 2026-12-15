import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { validateUsername } from "@/lib/roles";
import { signInWithIdentifier } from "@/lib/auth.functions";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";
import { PasswordInput } from "@/components/PasswordInput";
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
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const signInServer = useServerFn(signInWithIdentifier);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user) navigate({ to: "/home", search: {}, replace: true });
  }, [ready, user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const id = identifier.trim();
        if (id.includes("@")) {
          const { error } = await supabase.auth.signInWithPassword({ email: id, password });
          if (error) toast.error(t("invalidCredentials"));
          else navigate({ to: "/home", search: {} });
        } else {
          const res = await signInServer({ data: { identifier: id, password } });
          if (!res.ok) {
            toast.error(t("invalidCredentials"));
          } else {
            const { error } = await supabase.auth.setSession({
              access_token: res.access_token,
              refresh_token: res.refresh_token,
            });
            if (error) toast.error(error.message);
            else navigate({ to: "/home", search: {} });
          }
        }
      } else {
        const check = validateUsername(username);
        if (!check.ok) {
          toast.error(t("usernameInvalid"));
          return;
        }
        const { data: available, error: availErr } = await supabase.rpc("is_username_available", { _username: check.value });
        if (availErr) {
          toast.error(availErr.message);
          return;
        }
        if (!available) {
          toast.error(t("usernameTaken"));
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: check.value },
          },
        });
        if (error) toast.error(error.message);
        else if (data.session) navigate({ to: "/home", search: {} });
        else toast.success(t("checkEmail"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-card p-8 ring-1 ring-border">
      <h1 className="mb-6 text-2xl font-bold">{mode === "login" ? t("login") : t("signup")}</h1>
      <SocialAuthButtons disabled={busy} />
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>{t("orContinueWith")}</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={submit} className="space-y-4">
        {mode === "login" ? (
          <div className="space-y-1">
            <Label htmlFor="id">{t("usernameOrEmail")}</Label>
            <Input id="id" required maxLength={120} autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <Label htmlFor="un">{t("username")}</Label>
              <Input id="un" required minLength={2} maxLength={50} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t("usernameHint")}</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="em">{t("email")}</Label>
              <Input id="em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </>
        )}
        <div className="space-y-1"><Label htmlFor="pw">{t("password")}</Label><PasswordInput id="pw" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={busy}>{mode === "login" ? t("login") : t("signup")}</Button>
      </form>
      {mode === 'login' && <Link to="/forgot-password" className="mt-4 block text-sm text-primary underline">Esqueceu-se da sua palavra-passe?</Link>}
      <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 text-sm text-cyan hover:underline">
        {mode === "login" ? t("noAccount") : t("haveAccount")}
      </button>
    </div>
  );
}
