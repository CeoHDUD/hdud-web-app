// C:\HDUD_DATA\hdud-web-app\src\App.tsx

import { useEffect, useMemo, useRef, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";

import Login from "./auth/Login";
import AdminLogin from "./auth/AdminLogin";
import Signup from "./auth/Signup";
import ForgotPasswordPage from "./auth/ForgotPasswordPage";
import MemoriesPage from "./memories/MemoriesPage";
import MemoryDetailPage from "./memories/MemoryDetailPage";
import MemoryComposerPage from "./memories/MemoryComposerPage";

import AppShell from "./layouts/AppShell";
import AdminShell from "./admin/AdminShell";
import AdminPlansPage from "./admin/AdminPlansPage";
import AdminCampaignsPage from "./admin/AdminCampaignsPage";
import AdminAdsPage from "./admin/AdminAdsPage";
import AdminAIGovernancePage from "./admin/AdminAIGovernancePage";
import AdminMetricsPage from "./admin/AdminMetricsPage";
import AdminOperatorsPage from "./admin/AdminOperatorsPage";
import { canAccessAdminPathFromStorage, firstAdminPathFromStorage } from "./admin/adminNavigation";

import DashboardPage from "./pages/DashboardPage";
import FeedPage from "./pages/FeedPage";
import AuthorProfilePage from "./pages/AuthorProfilePage";
import ChaptersPage from "./pages/ChaptersPage";
import ChaptersListPage from "./pages/ChaptersListPage";
import ChapterEditorPage from "./pages/ChapterEditorPage";
import StoryEditorialPage from "./pages/StoryEditorialPage";
import BooksPage from "./pages/BooksPage";
import TimelinePage from "./pages/TimelinePage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import NetworkPage from "./pages/NetworkPage";
import MessagesPage from "./pages/MessagesPage";
import ConversationPage from "./pages/ConversationPage";
import NotificationPage from "./pages/NotificationPage";
import PlansPage from "./pages/PlansPage";
import StoriesPage from "./pages/StoriesPage";
import { AuthProvider } from "./context/AuthContext";

import QuotaModal from "./components/quota/QuotaModal";
import { setQuotaHandler } from "./lib/quotaInterceptor";

import {
  setUnauthorizedHandler,
  tryRefreshNow,
  setSessionExpiredNotice,
} from "./lib/api";

import CognitiveProfilePage from "./pages/CognitiveProfilePage";
import LifeTimelinePage from "./pages/LifeTimelinePage";

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function getSessionContextFromStorage(): string {
  try {
    // O JWT emitido pelo backend é a fonte primária para separar AUTHOR de OPERATOR.
    // Isso impede que profile/localStorage antigo faça um operador cair no shell de autor.
    const token = getTokenFromStorage();
    if (token) {
      const jwtContext = String((decodeJwtPayload(token) as any)?.session_context || "")
        .trim()
        .toUpperCase();
      if (jwtContext) return jwtContext;
    }

    const direct = String(localStorage.getItem("HDUD_SESSION_CONTEXT") || "").trim().toUpperCase();
    if (direct) return direct;
    const raw = localStorage.getItem("HDUD_PROFILE");
    if (!raw) return "";
    return String(JSON.parse(raw)?.session_context || "").trim().toUpperCase();
  } catch {
    return "";
  }
}

function setTokenToStorage(accessToken: string) {
  const t = String(accessToken || "");
  if (!t) return;

  localStorage.setItem("hdud_access_token", t);
  localStorage.setItem("HDUD_TOKEN", t);
  localStorage.setItem("access_token", t);
  localStorage.setItem("token", t);
}

function clearHdudSession() {
  const keys = [
    "hdud_access_token",
    "HDUD_TOKEN",
    "access_token",
    "token",
    "refresh_token",
    "hdud_refresh_token",
    "author_id",
    "HDUD_AUTHOR_ID",
    "user_id",
    "email",
    "HDUD_PROFILE",
    "HDUD_SESSION_CONTEXT",
    "HDUD_DIRTY",
  ];

  for (const k of keys) localStorage.removeItem(k);
}

function clearAfterLoginPath() {
  try {
    sessionStorage.removeItem("hdud_after_login_path");
    sessionStorage.removeItem("hdud_login_reason");
  } catch {}
}

function redirectToLogin(reason?: string) {
  const loginPath = getSessionContextFromStorage() === "OPERATOR" ? "/login/admin" : "/login";
  try {
    clearAfterLoginPath();
    if (reason) sessionStorage.setItem("hdud_login_reason", reason);
  } catch {}

  try {
    window.location.assign(loginPath);
  } catch {
    window.location.href = loginPath;
  }
}

type JwtPayload = {
  exp?: number;
};

function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function getTokenExpMs(token: string): number | null {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return null;
  return payload.exp * 1000;
}

function computeRefreshDelayMs(token: string, safetySeconds = 90): number | null {
  const expMs = getTokenExpMs(token);
  if (!expMs) return null;

  const nowMs = Date.now();
  const targetMs = expMs - safetySeconds * 1000;

  const delay = targetMs - nowMs;
  return Math.max(0, delay);
}

const DEBUG_AUTH = (import.meta as any).env?.VITE_DEBUG_AUTH === "1";

function emitAuthRefreshed() {
  if (!DEBUG_AUTH) return;
  try {
    window.dispatchEvent(new Event("hdud:auth-refreshed"));
  } catch {}
}

function emitAuthFail() {
  if (!DEBUG_AUTH) return;
  try {
    window.dispatchEvent(new Event("hdud:auth-fail"));
  } catch {}
}

function debugLog(...args: any[]) {
  if (!DEBUG_AUTH) return;
  console.debug("[HDUD][auth]", ...args);
}

const REFRESH_IF_EXP_WITHIN_MS = 5 * 60 * 1000;
const ACTIVITY_REFRESH_THROTTLE_MS = 60 * 1000;
const IDLE_AFTER_MS = 2 * 60 * 1000;

type DirtyState = {
  dirty: boolean;
  message?: string;
  source?: string;
};

type QuotaModalState = {
  open: boolean;
  type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED" | "AI_EXTERNAL_BUDGET_EXHAUSTED" | null;
  detail?: string;
};


type GlobalHesStateProps = {
  title?: string;
  subtitle?: string;
  tone?: "loading" | "unauthorized" | "empty" | "offline" | "error";
};

function GlobalHesState({
  title = "Preparando sua experiência...",
  subtitle = "Organizando sua sessão e abrindo a plataforma com segurança.",
  tone = "loading",
}: GlobalHesStateProps) {
  const icon =
    tone === "unauthorized"
      ? "↻"
      : tone === "offline"
        ? "⌁"
        : tone === "error"
          ? "!"
          : tone === "empty"
            ? "✦"
            : "✦";

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(820px 420px at 12% 0%, color-mix(in srgb, var(--hdud-accent-bg) 58%, transparent), transparent 66%), radial-gradient(720px 380px at 92% 12%, color-mix(in srgb, var(--hdud-warn-bg) 28%, transparent), transparent 70%), var(--hdud-bg)",
        color: "var(--hdud-text)",
        fontFamily: "inherit",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <div
        role={tone === "error" ? "alert" : "status"}
        aria-live={tone === "loading" ? "polite" : "assertive"}
        style={{
          width: "min(100%, 460px)",
          position: "relative",
          overflow: "hidden",
          borderRadius: 28,
          border:
            "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
          boxShadow:
            "0 28px 90px color-mix(in srgb, var(--hdud-shadow-2) 22%, transparent), inset 0 1px 0 rgba(255,255,255,0.28)",
          backdropFilter: "blur(16px)",
          padding: 28,
          textAlign: "center",
        }}
      >
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(460px 180px at 50% 0%, color-mix(in srgb, var(--hdud-accent-bg) 34%, transparent), transparent 72%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 1, display: "grid", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              margin: "0 auto",
              borderRadius: 18,
              display: "grid",
              placeItems: "center",
              border: "1px solid var(--hdud-accent-border)",
              background: "color-mix(in srgb, var(--hdud-accent-bg) 82%, transparent)",
              boxShadow:
                "0 16px 42px color-mix(in srgb, var(--hdud-accent-bg) 32%, transparent)",
              fontSize: 20,
              fontWeight: 950,
            }}
          >
            {icon}
          </div>

          <div
            style={{
              fontSize: 17,
              lineHeight: 1.2,
              fontWeight: 950,
              letterSpacing: "-0.04em",
            }}
          >
            {title}
          </div>

          <div
            style={{
              maxWidth: 340,
              margin: "0 auto",
              fontSize: 13,
              lineHeight: 1.55,
              fontWeight: 700,
              color: "var(--hdud-muted)",
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
    </div>
  );
}

type ProtectedAppAreaProps = {
  bootstrapped: boolean;
  isAuthed: boolean;
  onLogout: (target?: string) => void;
};

function ProtectedAppArea({
  bootstrapped,
  isAuthed,
  onLogout,
}: ProtectedAppAreaProps) {
  const location = useLocation();

  if (!bootstrapped) {
    return (
      <GlobalHesState />
    );
  }

  if (!isAuthed) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search + location.hash }}
      />
    );
  }

  if (getSessionContextFromStorage() === "OPERATOR") {
    return <Navigate to={firstAdminPathFromStorage()} replace />;
  }

  return (
    <AppShell onLogout={onLogout}>
      <Outlet />
    </AppShell>
  );
}

function ProtectedAdminArea({
  bootstrapped,
  isAuthed,
  onLogout,
}: ProtectedAppAreaProps) {
  const location = useLocation();
  const sessionContext = getSessionContextFromStorage();

  if (!bootstrapped) return <GlobalHesState />;
  if (!isAuthed || sessionContext !== "OPERATOR") {
    return <Navigate to="/login/admin" replace state={{ from: location.pathname }} />;
  }

  if (!canAccessAdminPathFromStorage(location.pathname)) {
    return <Navigate to={firstAdminPathFromStorage()} replace />;
  }

  return <AdminShell onLogout={onLogout} onSwitchOperator={() => onLogout("/login/admin")} />;
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [quotaModal, setQuotaModal] = useState<QuotaModalState>({
    open: false,
    type: null,
    detail: undefined,
  });

  const refreshTimerRef = useRef<number | null>(null);
  const lastActivityAtRef = useRef<number>(Date.now());
  const lastActivityRefreshAtRef = useRef<number>(0);

  const dirtyRef = useRef<DirtyState>({
    dirty: false,
    message: "Você tem alterações não salvas. Deseja sair sem salvar?",
    source: "",
  });

  function isDirtyNow() {
    return !!dirtyRef.current?.dirty;
  }

  function confirmLeave(custom?: string) {
    const msg =
      custom ||
      dirtyRef.current?.message ||
      "Você tem alterações não salvas. Deseja sair sem salvar?";
    return window.confirm(msg);
  }

  useEffect(() => {
    setQuotaHandler((payload) => {
      setQuotaModal({
        open: true,
        type: payload.type,
        detail: payload.detail,
      });
    });
  }, []);

  useEffect(() => {
    function onDirty(e: Event) {
      const ce = e as CustomEvent<DirtyState>;
      const d = ce?.detail;
      dirtyRef.current = {
        dirty: !!d?.dirty,
        message: d?.message || dirtyRef.current.message,
        source: d?.source || dirtyRef.current.source,
      };
    }

    window.addEventListener("hdud:dirty", onDirty as any);
    return () => window.removeEventListener("hdud:dirty", onDirty as any);
  }, []);

  useEffect(() => {
    function onPopState() {
      if (!isDirtyNow()) return;

      const ok = confirmLeave(
        "Você tem alterações não salvas. Deseja voltar/avançar e perder essas alterações?"
      );

      if (!ok) {
        try {
          history.pushState(null, "", window.location.href);
        } catch {}
      }
    }

    try {
      history.pushState(null, "", window.location.href);
    } catch {}

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    function onHashChange(e: HashChangeEvent) {
      if (!isDirtyNow()) return;

      const ok = confirmLeave(
        "Você tem alterações não salvas. Deseja continuar e perder essas alterações?"
      );

      if (!ok) {
        e.preventDefault?.();
        try {
          window.location.hash = new URL(e.oldURL).hash;
        } catch {}
      }
    }

    window.addEventListener("hashchange", onHashChange as any);
    return () => window.removeEventListener("hashchange", onHashChange as any);
  }, []);

  useEffect(() => {
    const t = getTokenFromStorage();
    if (t) {
      setTokenToStorage(t);
      setToken(t);
    }
    setBootstrapped(true);
  }, []);

  function handleLoggedIn(accessToken: string, target = "/dashboard") {
    setTokenToStorage(accessToken);
    setToken(accessToken);
    clearAfterLoginPath();

    try {
      window.dispatchEvent(new Event("hdud:auth-changed"));
    } catch {}

    try {
      window.location.assign(target);
    } catch {
      window.location.href = target;
    }
  }

  function handleLogout(target = "/login") {
    if (isDirtyNow()) {
      const ok = confirmLeave("Você tem alterações não salvas. Deseja sair mesmo assim?");
      if (!ok) return;
    }

    try {
      clearHdudSession();
      clearAfterLoginPath();
      setToken(null);
      setSessionExpiredNotice(null);

      try {
        window.dispatchEvent(new Event("hdud:auth-changed"));
      } catch {}
    } finally {
      try {
        window.location.assign(target);
      } catch {
        window.location.href = target;
      }
    }
  }

  useEffect(() => {
    setUnauthorizedHandler(async (reason) => {
      debugLog("unauthorized handler fired:", reason);

      try {
        const ok = await tryRefreshNow();
        if (ok) {
          const t = getTokenFromStorage();
          if (t) {
            setTokenToStorage(t);
            setToken(t);
            emitAuthRefreshed();
            return true;
          }
        }
      } catch {}

      emitAuthFail();
      clearHdudSession();
      clearAfterLoginPath();
      setToken(null);
      setSessionExpiredNotice("Sessão expirada. Faça login novamente.");

      try {
        window.dispatchEvent(new Event("hdud:auth-changed"));
      } catch {}

      redirectToLogin("session_expired");
      return false;
    });
  }, []);

  useEffect(() => {
    if (!token) return;

    const delay = computeRefreshDelayMs(token, 90);
    if (delay == null) return;

    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);

    refreshTimerRef.current = window.setTimeout(async () => {
      try {
        const ok = await tryRefreshNow();
        if (ok) {
          const t = getTokenFromStorage();
          if (t) {
            setTokenToStorage(t);
            setToken(t);
            emitAuthRefreshed();

            try {
              window.dispatchEvent(new Event("hdud:auth-changed"));
            } catch {}
          }
        }
      } catch {
        emitAuthFail();
      }
    }, delay);

    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    function onActivity() {
      lastActivityAtRef.current = Date.now();
    }

    window.addEventListener("mousemove", onActivity);
    window.addEventListener("keydown", onActivity);
    window.addEventListener("scroll", onActivity, { passive: true });
    window.addEventListener("click", onActivity);

    return () => {
      window.removeEventListener("mousemove", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onActivity as any);
      window.removeEventListener("click", onActivity);
    };
  }, []);

  useEffect(() => {
    if (!token) return;

    const check = async () => {
      const exp = getTokenExpMs(token);
      if (!exp) return;

      const now = Date.now();
      const within = exp - now;

      const idle = now - lastActivityAtRef.current;
      if (idle < IDLE_AFTER_MS) return;

      if (within <= REFRESH_IF_EXP_WITHIN_MS) {
        const sinceLast = now - lastActivityRefreshAtRef.current;
        if (sinceLast < ACTIVITY_REFRESH_THROTTLE_MS) return;

        lastActivityRefreshAtRef.current = now;
        try {
          const ok = await tryRefreshNow();
          if (ok) {
            const t = getTokenFromStorage();
            if (t) {
              setTokenToStorage(t);
              setToken(t);
              emitAuthRefreshed();

              try {
                window.dispatchEvent(new Event("hdud:auth-changed"));
              } catch {}
            }
          }
        } catch {
          emitAuthFail();
        }
      }
    };

    function onFocus() {
      void check();
    }

    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [token]);

  const isAuthed = useMemo(() => !!token, [token]);

  return (
    <AuthProvider>
      <>
        <Routes>
          <Route
            path="/login"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : isAuthed ? (
                <Navigate to={getSessionContextFromStorage() === "OPERATOR" ? firstAdminPathFromStorage() : "/dashboard"} replace />
              ) : (
                <Login onLoggedIn={(accessToken, target) => handleLoggedIn(accessToken, target || "/dashboard")} />
              )
            }
          />

          <Route
            path="/login/admin"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : isAuthed && getSessionContextFromStorage() === "OPERATOR" ? (
                <Navigate to={firstAdminPathFromStorage()} replace />
              ) : (
                <AdminLogin onLoggedIn={(accessToken, target) => handleLoggedIn(accessToken, target || firstAdminPathFromStorage())} />
              )
            }
          />

          <Route
            path="/signup"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : isAuthed ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Signup onLoggedIn={(accessToken) => handleLoggedIn(accessToken)} />
              )
            }
          />

          <Route
            path="/forgot-password"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : isAuthed ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <ForgotPasswordPage />
              )
            }
          />

          <Route
            element={
              <ProtectedAdminArea
                bootstrapped={bootstrapped}
                isAuthed={isAuthed}
                onLogout={handleLogout}
              />
            }
          >
            <Route path="/admin/plans" element={<AdminPlansPage />} />
            <Route path="/admin/campaigns" element={<AdminCampaignsPage />} />
            <Route path="/admin/ads" element={<AdminAdsPage />} />
            <Route path="/admin/ai-governance" element={<AdminAIGovernancePage />} />
            <Route path="/admin/metrics" element={<AdminMetricsPage />} />
            <Route path="/admin/operators" element={<AdminOperatorsPage />} />
          </Route>

          <Route
            element={
              <ProtectedAppArea
                bootstrapped={bootstrapped}
                isAuthed={isAuthed}
                onLogout={handleLogout}
              />
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/authors/:authorId" element={<AuthorProfilePage />} />
            <Route path="/stories" element={<StoriesPage />} />
            <Route path="/stories/:storyId" element={<StoriesPage />} />
            <Route path="/stories/:storyId/timeline" element={<StoriesPage />} />
            <Route path="/chapters" element={<ChaptersListPage />} />
            <Route path="/chapters/:id" element={<ChapterEditorPage />} />
			<Route path="/stories/:storyId/editorial" element={<StoryEditorialPage />} />
            <Route path="/books" element={<BooksPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
			<Route path="/life-timeline" element={<LifeTimelinePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/network" element={<NetworkPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/messages/:conversationId" element={<ConversationPage />} />
            <Route path="/notifications" element={<NotificationPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/plans" element={<PlansPage />} />
			<Route path="/cognitive-profile" element={<CognitiveProfilePage />} />

            <Route
              path="/memories/new"
              element={<MemoryComposerPage token={token} onLogout={handleLogout} />}
            />
            <Route
              path="/memories/:id"
              element={<MemoryDetailPage token={token} onLogout={handleLogout} />}
            />
            <Route
              path="/memories"
              element={<MemoriesPage token={token} onLogout={handleLogout} />}
            />
          </Route>

          <Route
            path="/"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : (
                <Navigate to={isAuthed ? (getSessionContextFromStorage() === "OPERATOR" ? firstAdminPathFromStorage() : "/dashboard") : "/login"} replace />
              )
            }
          />

          <Route
            path="*"
            element={
              !bootstrapped ? (
                <GlobalHesState />
              ) : (
                <Navigate to={isAuthed ? (getSessionContextFromStorage() === "OPERATOR" ? firstAdminPathFromStorage() : "/dashboard") : "/login"} replace />
              )
            }
          />
        </Routes>

        <QuotaModal
          open={quotaModal.open}
          type={quotaModal.type}
          detail={quotaModal.detail}
          onClose={() =>
            setQuotaModal({
              open: false,
              type: null,
              detail: undefined,
            })
          }
        />
      </>
    </AuthProvider>
  );
}