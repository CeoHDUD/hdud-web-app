// C:\HDUD_DATA\hdud-web-app\src\auth\Login.tsx
// GO LIVE 004.8.1 — Login definitivo, componentizado e sem CSS inline.

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { firstAdminPath } from "../admin/adminNavigation";
import {
  HDUD_AUTH_NOTICE_EXPIRED,
  HDUD_AUTH_NOTICE_KEY,
  parseJsonSafe,
} from "../lib/api";
import {
  AuthButton,
  AuthCard,
  AuthDivider,
  AuthFeedback,
  AuthInput,
  AuthLayout,
  AuthLogo,
  EmailIcon,
  LockIcon,
  UserIcon,
} from "../components/auth";

type LoginResponse = {
  access_token?: string;
  refresh_token?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: Record<string, any> & {
    authorId?: string | number;
    author_id?: string | number;
  };
};

type Props = {
  onLoggedIn: (accessToken: string, target?: string) => void;
};

function asPlainObject(value: any): Record<string, any> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : null;
}

function normalizeProfilePayload(payload: any): Record<string, any> | null {
  const root = asPlainObject(payload);
  if (!root) return null;

  const profile = asPlainObject(root.profile);
  const author = asPlainObject(root.author);
  const user = asPlainObject(root.user);
  const data = asPlainObject(root.data);
  const merged = { ...(user || {}), ...(author || {}), ...(profile || {}), ...(data || {}), ...root };

  const authorId = merged.author_id ?? merged.authorId ?? author?.author_id ?? author?.authorId ?? null;
  const name = merged.name ?? merged.display_name ?? merged.name_public ?? merged.author_name ?? author?.name_public ?? null;
  const avatar = merged.avatar_url ?? merged.avatarUrl ?? merged.photo_url ?? merged.photoUrl ?? author?.avatar_url ?? null;

  return {
    ...merged,
    author_id: authorId,
    authorId,
    name,
    display_name: merged.display_name ?? name,
    name_public: merged.name_public ?? name,
    avatar_url: avatar,
    bio: merged.bio ?? merged.subtitle ?? merged.description ?? "",
    headline: merged.headline ?? merged.role ?? merged.title ?? "",
  };
}

function hasUsefulProfile(value: any): boolean {
  const profile = normalizeProfilePayload(value);
  if (!profile) return false;
  const name = String(profile.name ?? profile.display_name ?? profile.name_public ?? "").trim();
  return Boolean(String(profile.avatar_url ?? "").trim()) || Boolean(name && name !== "Autor HDUD");
}

async function fetchProfileWithFallback(accessToken: string) {
  for (const endpoint of ["/api/me/profile", "/me/profile", "/profile"]) {
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        cache: "no-store",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) continue;
      const normalized = normalizeProfilePayload(await response.json().catch(() => null));
      if (normalized && hasUsefulProfile(normalized)) return normalized;
    } catch {
      // tenta o próximo endpoint compatível
    }
  }
  return null;
}

function friendlyLoginError(status: number, raw: string): string {
  const parsed = parseJsonSafe(raw);
  const backendMessage = parsed && (parsed.detail || parsed.error || parsed.message);
  if (status === 401 || status === 403) return "E-mail ou senha inválidos. Revise os dados e tente novamente.";
  if (status === 408 || status === 504) return "A conexão demorou mais que o esperado. Tente novamente.";
  if (status >= 500) return "A HDUD está temporariamente indisponível. Tente novamente em instantes.";
  return String(backendMessage || raw || `Não foi possível entrar (HTTP ${status}).`);
}

export default function Login({ onLoggedIn }: Props) {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  const syncAutofill = useCallback(() => {
    const nextEmail = emailRef.current?.value ?? "";
    const nextPassword = passwordRef.current?.value ?? "";
    setEmail((current) => (current === nextEmail ? current : nextEmail));
    setPassword((current) => (current === nextPassword ? current : nextPassword));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 3800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    syncAutofill();
    const timers = [50, 150, 350, 700, 1200, 2000].map((delay) =>
      window.setTimeout(syncAutofill, delay),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [syncAutofill]);

  useEffect(() => {
    try {
      const authNotice = sessionStorage.getItem(HDUD_AUTH_NOTICE_KEY);
      if (authNotice === HDUD_AUTH_NOTICE_EXPIRED) {
        setNotice("Sua sessão expirou por segurança. Entre novamente para continuar.");
      } else if (authNotice) {
        setNotice(authNotice);
      }
      sessionStorage.removeItem(HDUD_AUTH_NOTICE_KEY);
    } catch {
      // storage pode estar indisponível em navegação privada restrita
    }
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;

    const submittedEmail = (emailRef.current?.value ?? email).trim();
    const submittedPassword = passwordRef.current?.value ?? password;
    if (!submittedEmail || !submittedPassword) {
      setError("Informe seu e-mail e sua senha para continuar.");
      syncAutofill();
      return;
    }

    setEmail(submittedEmail);
    setPassword(submittedPassword);
    setLoading(true);
    setError(null);

    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      const isCorporateOperator = submittedEmail.toLowerCase().endsWith("@hdud.ai");

      if (isCorporateOperator) {
        const response = await fetch("/api/admin/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: submittedEmail, password: submittedPassword }),
          signal: controller.signal,
        }).finally(() => window.clearTimeout(timeout));

        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error || "Credenciais administrativas inválidas ou acesso não autorizado.");
        }

        const accessToken = String(payload?.access_token || payload?.token || "").trim();
        const refreshToken = payload?.refresh_token ? String(payload.refresh_token) : null;
        if (!accessToken) throw new Error("A autenticação administrativa não retornou token válido.");

        const contextResponse = await fetch("/api/admin/auth/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        const contextPayload = await contextResponse.json().catch(() => null);
        if (!contextResponse.ok || !contextPayload?.ok) {
          throw new Error("Não foi possível carregar o contexto administrativo.");
        }

        const operatorProfile = {
          ...(contextPayload.user || payload.user || {}),
          session_context: "OPERATOR",
          roles: contextPayload.roles || [],
          permissions: contextPayload.permissions || [],
        };

        setAuth(accessToken, operatorProfile, refreshToken);
        localStorage.removeItem("author_id");
        localStorage.removeItem("HDUD_AUTHOR_ID");
        onLoggedIn(accessToken, firstAdminPath(operatorProfile.permissions || []));
        return;
      }

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: submittedEmail, password: submittedPassword }),
        signal: controller.signal,
      }).finally(() => window.clearTimeout(timeout));

      if (!response.ok) throw new Error(friendlyLoginError(response.status, await response.text().catch(() => "")));

      const data = (await response.json()) as LoginResponse;
      const accessToken = String(data.access_token ?? data.accessToken ?? "");
      const refreshToken = data.refresh_token ?? data.refreshToken ?? null;
      if (!accessToken) throw new Error("A autenticação foi concluída sem um token de acesso válido.");

      setAuth(accessToken, data.user ?? null, refreshToken ? String(refreshToken) : null);
      const hydrated = await fetchProfileWithFallback(accessToken);
      const finalProfile = hydrated ?? normalizeProfilePayload(data.user) ?? data.user ?? null;
      if (finalProfile) setAuth(accessToken, finalProfile, refreshToken ? String(refreshToken) : null);

      const authorId = finalProfile?.author_id ?? finalProfile?.authorId ?? data.user?.author_id ?? data.user?.authorId ?? null;
      if (authorId !== null && String(authorId).trim()) {
        localStorage.setItem("author_id", String(authorId));
        localStorage.setItem("HDUD_AUTHOR_ID", String(authorId));
      } else {
        localStorage.removeItem("author_id");
        localStorage.removeItem("HDUD_AUTHOR_ID");
      }

      onLoggedIn(accessToken, "/dashboard");
    } catch (reason: any) {
      setError(reason?.name === "AbortError" ? "A conexão demorou mais que o esperado. Tente novamente." : reason?.message || "Erro inesperado no login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout showIntro={showIntro}>
      <AuthCard ariaLabel="Entrar na HDUD">
        <AuthLogo
          title={<>Entre para continuar<br />escrevendo sua história.</>}
          subtitle="Histórias de um Desconhecido até então"
        />

        {notice ? <AuthFeedback>{notice}</AuthFeedback> : null}
        {error ? <AuthFeedback tone="error">{error}</AuthFeedback> : null}

        <form className="hdud-auth-form" onSubmit={handleSubmit} noValidate>
          <AuthInput
            ref={emailRef}
            label="E-mail"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            onInput={syncAutofill}
            onFocus={syncAutofill}
            onBlur={syncAutofill}
            onAnimationStart={syncAutofill}
            autoComplete="email"
            inputMode="email"
            placeholder="seu@email.com"
            icon={<EmailIcon />}
            required
          />
          <AuthInput
            ref={passwordRef}
            label="Senha"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onInput={syncAutofill}
            onFocus={syncAutofill}
            onBlur={syncAutofill}
            onAnimationStart={syncAutofill}
            autoComplete="current-password"
            placeholder="••••••••••"
            icon={<LockIcon />}
            required
          />
          <AuthButton type="submit" loading={loading} icon="→">
            {loading ? "Entrando..." : "Entrar"}
          </AuthButton>
        </form>

        <div className="hdud-auth-inline-actions">
          <AuthButton type="button" variant="text" onClick={() => navigate("/forgot-password")}>Esqueci minha senha</AuthButton>
        </div>

        <AuthDivider />
        <AuthButton type="button" variant="secondary" icon={<UserIcon />} onClick={() => navigate("/signup")}>
          Criar novo usuário
        </AuthButton>
        <div className="hdud-auth-footer">Cada vida carrega memórias, capítulos e um legado que merece existir.</div>
      </AuthCard>
    </AuthLayout>
  );
}
