// C:\HDUD_DATA\hdud-web-app\src\auth\Signup.tsx

import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { parseJsonSafe, setAuthTokens } from "../lib/api";

type SignupResponse = {
  access_token?: string;
  refresh_token?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: {
    user_id?: string | number;
    author_id?: string | number;
    authorId?: string | number;
    email?: string;
    display_name?: string;
    full_name?: string;
  };
};

type Props = {
  onLoggedIn: (accessToken: string) => void;
};

export default function Signup({ onLoggedIn }: Props) {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ui = {
    bg: "#F6EFE4",
    card: "rgba(255,255,255,0.86)",
    ink: "#0F172A",
    muted: "rgba(15, 23, 42, 0.68)",
    borderStrong: "rgba(15, 23, 42, 0.14)",
    primary: "#0B4F8A",
    errorBg: "#FFF4F4",
    errorBorder: "rgba(220, 38, 38, 0.24)",
    errorInk: "rgba(153, 27, 27, 0.95)",
    shadow: "0 34px 90px rgba(15, 23, 42, 0.14)",
  };

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    height: 52,
    padding: "0 14px",
    fontSize: 14,
    borderRadius: 16,
    border: `1px solid ${ui.borderStrong}`,
    background: "rgba(255,255,255,0.92)",
    color: ui.ink,
    outline: "none",
    boxSizing: "border-box",
  };

  const canSubmit = useMemo(() => {
    return (
      fullName.trim().length >= 3 &&
      email.trim().length > 0 &&
      password.trim().length >= 6 &&
      !loading
    );
  }, [fullName, email, password, loading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const payload = {
        full_name: fullName.trim(),
        display_name: displayName.trim() || fullName.trim(),
        email: email.trim(),
        password,
      };

      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        const maybeJson = parseJsonSafe(t);
        const msg =
          (maybeJson && (maybeJson.detail || maybeJson.error)) ||
          t ||
          `Falha no cadastro (HTTP ${res.status}).`;
        throw new Error(String(msg));
      }

      const data = (await res.json()) as SignupResponse;

      const accessToken = data.access_token ?? data.accessToken ?? "";
      const refreshToken = data.refresh_token ?? data.refreshToken ?? "";
      const user = data.user ?? {};
      const authorId = user.author_id ?? user.authorId ?? null;

      if (!accessToken) {
        throw new Error(
          "Cadastro concluído, mas a API não retornou access token. Ajuste o backend para login automático após signup."
        );
      }

      setAuthTokens(String(accessToken), refreshToken ? String(refreshToken) : undefined);

      if (authorId !== null && authorId !== undefined && String(authorId).trim()) {
        localStorage.setItem("author_id", String(authorId));
        localStorage.setItem("HDUD_AUTHOR_ID", String(authorId));
      } else {
        localStorage.removeItem("author_id");
        localStorage.removeItem("HDUD_AUTHOR_ID");
      }

      onLoggedIn(String(accessToken));
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setErrorMsg(err?.message || "Erro inesperado no cadastro.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: ui.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: ui.card,
          borderRadius: 28,
          boxShadow: ui.shadow,
          padding: 30,
          border: "1px solid rgba(255,255,255,0.85)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <img
            src="/logo_hdud.png"
            alt="HDUD"
            style={{ width: 74, height: 74, objectFit: "contain", marginBottom: 12 }}
          />
          <h1
            style={{
              margin: 0,
              color: ui.ink,
              fontSize: 28,
              lineHeight: 1.1,
            }}
          >
            Criar novo usuário
          </h1>
          <p
            style={{
              margin: "10px 0 0",
              color: ui.muted,
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            Vamos criar o segundo login real da HDUD para validar a camada social.
          </p>
        </div>

        {errorMsg ? (
          <div
            style={{
              background: ui.errorBg,
              border: `1px solid ${ui.errorBorder}`,
              color: ui.errorInk,
              borderRadius: 14,
              padding: "12px 14px",
              marginBottom: 14,
              fontSize: 13,
              lineHeight: 1.45,
            }}
          >
            {errorMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: ui.muted }}>
              Nome completo
            </label>
            <input
              style={fieldStyle}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nome completo"
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: ui.muted }}>
              Nome de exibição
            </label>
            <input
              style={fieldStyle}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Como deseja aparecer"
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: ui.muted }}>
              E-mail
            </label>
            <input
              style={fieldStyle}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="novo.usuario@hdud.com"
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: ui.muted }}>
              Senha
            </label>
            <input
              style={fieldStyle}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="mínimo 6 caracteres"
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            style={{
              width: "100%",
              height: 52,
              borderRadius: 16,
              border: "none",
              background: canSubmit ? ui.primary : "rgba(11,79,138,0.35)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 15,
              cursor: canSubmit ? "pointer" : "not-allowed",
            }}
          >
            {loading ? "Criando usuário..." : "Criar usuário"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => navigate("/login")}
          style={{
            width: "100%",
            height: 46,
            marginTop: 12,
            borderRadius: 14,
            border: `1px solid ${ui.borderStrong}`,
            background: "transparent",
            color: ui.ink,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Voltar para login
        </button>
      </div>
    </div>
  );
}