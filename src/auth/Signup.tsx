// C:\HDUD_DATA\hdud-web-app\src\auth\Signup.tsx

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { parseJsonSafe } from "../lib/api";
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

type Props = { onLoggedIn: (accessToken: string) => void };
type SignupResponse = {
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  user?: Record<string, any>;
};

function messageFromResponse(status: number, raw: string) {
  const parsed = parseJsonSafe(raw);
  const backend = parsed && (parsed.detail || parsed.error || parsed.message);
  if (status === 409) return "Já existe uma conta cadastrada com este e-mail.";
  if (status === 400 || status === 422) return String(backend || "Revise os dados informados para concluir seu cadastro.");
  if (status >= 500) return "Não foi possível concluir o cadastro agora. Tente novamente em instantes.";
  return String(backend || raw || `Falha no cadastro (HTTP ${status}).`);
}

export default function Signup({ onLoggedIn }: Props) {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      setError("Preencha todos os campos para criar sua conta.");
      return;
    }
    if (password.length < 8) {
      setError("Sua senha deve possuir pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas informadas não são iguais.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
        signal: controller.signal,
      }).finally(() => window.clearTimeout(timeout));

      if (!response.ok) throw new Error(messageFromResponse(response.status, await response.text().catch(() => "")));
      const data = (await response.json().catch(() => ({}))) as SignupResponse;
      const accessToken = String(data.access_token ?? data.accessToken ?? "");
      const refreshToken = data.refresh_token ?? data.refreshToken ?? null;

      if (accessToken) {
        setAuth(accessToken, data.user ?? null, refreshToken ? String(refreshToken) : null);
        onLoggedIn(accessToken);
        navigate("/dashboard", { replace: true });
        return;
      }

      sessionStorage.setItem("hdud_auth_notice", "Cadastro concluído. Entre com seu e-mail e sua senha.");
      navigate("/login", { replace: true });
    } catch (reason: any) {
      setError(reason?.name === "AbortError" ? "A conexão demorou mais que o esperado. Tente novamente." : reason?.message || "Erro inesperado no cadastro.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <AuthCard ariaLabel="Criar conta HDUD">
        <AuthLogo title={<>Comece a preservar<br />a sua história.</>} subtitle="Sua jornada na HDUD começa aqui" />
        {error ? <AuthFeedback tone="error">{error}</AuthFeedback> : null}
        <form className="hdud-auth-form" onSubmit={handleSubmit} noValidate>
          <AuthInput label="Nome" name="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Como deseja ser chamado" icon={<UserIcon />} required />
          <AuthInput label="E-mail" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" placeholder="seu@email.com" icon={<EmailIcon />} required />
          <AuthInput label="Senha" name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="Mínimo de 8 caracteres" icon={<LockIcon />} required />
          <AuthInput label="Confirme sua senha" name="confirmPassword" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Repita sua senha" icon={<LockIcon />} required />
          <AuthButton type="submit" loading={loading} icon="→">{loading ? "Criando sua conta..." : "Criar minha conta"}</AuthButton>
        </form>
        <AuthDivider label="já possui uma conta?" />
        <AuthButton type="button" variant="secondary" onClick={() => navigate("/login")}>Entrar na HDUD</AuthButton>
        <div className="hdud-auth-footer">Sua história pertence a você. A HDUD existe para ajudá-la a permanecer.</div>
      </AuthCard>
    </AuthLayout>
  );
}
