import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { firstAdminPath } from "../admin/adminNavigation";
import {
  AuthButton,
  AuthCard,
  AuthFeedback,
  AuthInput,
  AuthLayout,
  AuthLogo,
  EmailIcon,
  LockIcon,
} from "../components/auth";

type Props = {
  onLoggedIn: (accessToken: string, target?: string) => void;
};

export default function AdminLogin({ onLoggedIn }: Props) {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;

    const submittedEmail = (emailRef.current?.value ?? email).trim();
    const submittedPassword = passwordRef.current?.value ?? password;
    if (!submittedEmail || !submittedPassword) {
      setError("Informe seu e-mail corporativo e sua senha.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: submittedEmail, password: submittedPassword }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || "Não foi possível entrar na Administração HDUD.");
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

      const profile = {
        ...(contextPayload.user || payload.user || {}),
        session_context: "OPERATOR",
        roles: contextPayload.roles || [],
        permissions: contextPayload.permissions || [],
      };

      setAuth(accessToken, profile, refreshToken);
      const target = firstAdminPath(profile.permissions || []);
      onLoggedIn(accessToken, target);
    } catch (reason: any) {
      setError(reason?.message || "Erro inesperado no login administrativo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout showIntro={showIntro}>
      <AuthCard ariaLabel="Entrar na Administração HDUD">
        <AuthLogo
          title={<>Administração HDUD</>}
          subtitle="Acesso interno da empresa"
        />
        {error ? <AuthFeedback tone="error">{error}</AuthFeedback> : null}
        <form className="hdud-auth-form" onSubmit={handleSubmit} noValidate>
          <AuthInput
            ref={emailRef}
            label="E-mail corporativo"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="nome@hdud.ai"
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
            autoComplete="current-password"
            placeholder="••••••••••"
            icon={<LockIcon />}
            required
          />
          <AuthButton type="submit" loading={loading} icon="→">
            {loading ? "Entrando..." : "Entrar na Administração"}
          </AuthButton>
        </form>
        <div className="hdud-auth-inline-actions">
          <AuthButton type="button" variant="text" onClick={() => navigate("/login")}>Voltar ao acesso da plataforma</AuthButton>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
