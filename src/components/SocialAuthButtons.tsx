import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { usePrefs } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import appleLogoAsset from "@/assets/apple-logo.png.asset.json";

type Provider = "google" | "apple" | "microsoft";

export function SocialAuthButtons({ disabled = false, onSuccess }: { disabled?: boolean; onSuccess?: (() => void) | undefined }) {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const [active, setActive] = useState<Provider | null>(null);

  const start = async (provider: Provider) => {
    if (disabled || active) return;
    setActive(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(result.error.message || t("socialAuthFailed"));
        setActive(null);
        return;
      }
      if (result.redirected) return;
      if (onSuccess) onSuccess();
      else navigate({ to: "/home", search: {} });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("socialAuthFailed"));
      setActive(null);
    }
  };

  const isBusy = disabled || active !== null;

  return (
    <div className="space-y-2.5">
      <Button type="button" variant="ghost" disabled={isBusy} onClick={() => void start("google")} className="btn-oauth-google h-10 w-full justify-center">
        <svg aria-hidden="true" width="18" height="18" className="h-[18px] w-[18px] shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
        </svg>
        <span>{t("continueWithGoogle")}</span>
      </Button>

      <Button type="button" variant="ghost" disabled={isBusy} onClick={() => void start("apple")} className="btn-oauth-apple h-10 w-full justify-center">
        <img src={appleLogoAsset.url} alt="" aria-hidden="true" className="apple-logo-img h-[18px] w-auto shrink-0 object-contain" />
        <span>{t("continueWithApple")}</span>
      </Button>

      <Button type="button" variant="ghost" disabled={isBusy} onClick={() => void start("microsoft")} className="btn-oauth-microsoft h-10 w-full justify-center">
        <svg aria-hidden="true" width="18" height="18" className="h-[18px] w-[18px] shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21">
          <rect x="1" y="1" width="9" height="9" fill="#F25022" />
          <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
          <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
          <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
        </svg>
        <span>{t("continueWithMicrosoft")}</span>
      </Button>
    </div>
  );
}