// C:\HDUD_DATA\hdud-web-app\src\App.tsx

import { useEffect, useMemo, useRef, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";

import Login from "./auth/Login";
import Signup from "./auth/Signup";
import MemoriesPage from "./memories/MemoriesPage";
import MemoryDetailPage from "./memories/MemoryDetailPage";

import AppShell from "./layouts/AppShell";

import DashboardPage from "./pages/DashboardPage";
import FeedPage from "./pages/FeedPage";
import ChaptersPage from "./pages/ChaptersPage";
import TimelinePage from "./pages/TimelinePage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import NetworkPage from "./pages/NetworkPage";
import PlansPage from "./pages/PlansPage";
import { AuthProvider } from "./context/AuthContext";

import QuotaModal from "./components/quota/QuotaModal";
import { setQuotaHandler } from "./lib/quotaInterceptor";

import {
  setUnauthorizedHandler,
  tryRefreshNow,
  setSessionExpiredNotice,
} from "./lib/api";

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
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
    "HDUD_DIRTY",
  ];

  for (const k of keys) localStorage.removeItem(k);
}

function setAfterLoginPath(path: string, reason?: string) {
  try {
    const p = String(path || "").trim();
    if (p) sessionStorage.setItem("hdud_after_login_path", p);
    if (reason) sessionStorage.setItem("hdud_login_reason", reason);
  } catch {}
}

function consumeAfterLoginPath(): string | null {
  try {
    const p = sessionStorage.getItem("hdud_after_login_path");
    if (p) sessionStorage.removeItem("hdud_after_login_path");
    sessionStorage.removeItem("hdud_login_reason");
    return p || null;
  } catch {
    return null;
  }
}

function clearAfterLoginPath() {
  try {
    sessionStorage.removeItem("hdud_after_login_path");
    sessionStorage.removeItem("hdud_login_reason");
  } catch {}
}

function redirectToLogin(reason?: string) {
  try {
    setAfterLoginPath(
      window.location.pathname + window.location.search + window.location.hash,
      reason
    );
  } catch {}

  try {
    window.location.assign("/login");
  } catch {
    window.location.href = "/login";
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

type LoginOptions = {
  forceDashboard?: boolean;
};

type QuotaModalState = {
  open: boolean;
  type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED" | null;
  detail?: string;
};

type ProtectedAppAreaProps = {
  bootstrapped: boolean;
  isAuthed: boolean;
  onLogout: () => void;
};

function ProtectedAppArea({
  bootstrapped,
  isAuthed,
  onLogout,
}: ProtectedAppAreaProps) {
  const location = useLocation();

  if (!bootstrapped) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f5f1e8",
          color: "#111827",
          fontFamily: "inherit",
        }}
      >
        <div
          style={{
            padding: 24,
            borderRadius: 20,
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          Preparando sua experiência...
        </div>
      </div>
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

  return (
    <AppShell onLogout={onLogout}>
      <Outlet />
    </AppShell>
  );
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

  function handleLoggedIn(accessToken: string, options?: LoginOptions) {
    setTokenToStorage(accessToken);
    setToken(accessToken);

    try {
      window.dispatchEvent(new Event("hdud:auth-changed"));
    } catch {}

    const forceDashboard = !!options?.forceDashboard;

    if (forceDashboard) {
      clearAfterLoginPath();
      try {
        window.location.assign("/dashboard");
        return;
      } catch {}
    }

    const after = consumeAfterLoginPath();
    const p = String(after || "").trim();

    const isChapters =
      p === "/chapters" ||
      p.startsWith("/chapters?") ||
      p.startsWith("/chapters#") ||
      p.startsWith("/chapters/");

    const isLoginish =
      p === "/login" ||
      p.startsWith("/login?") ||
      p.startsWith("/login#") ||
      p === "/signup" ||
      p.startsWith("/signup?") ||
      p.startsWith("/signup#");

    if (p && !isChapters && !isLoginish) {
      try {
        window.location.assign(p);
        return;
      } catch {}
    }

    try {
      window.location.assign("/dashboard");
    } catch {}
  }

  function handleLogout() {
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
      redirectToLogin("logout");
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
                <div
                  style={{
                    minHeight: "100vh",
                    display: "grid",
                    placeItems: "center",
                    background: "#f5f1e8",
                    color: "#111827",
                    fontFamily: "inherit",
                  }}
                >
                  <div
                    style={{
                      padding: 24,
                      borderRadius: 20,
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    Preparando sua experiência...
                  </div>
                </div>
              ) : isAuthed ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Login onLoggedIn={(accessToken) => handleLoggedIn(accessToken)} />
              )
            }
          />

          <Route
            path="/signup"
            element={
              !bootstrapped ? (
                <div
                  style={{
                    minHeight: "100vh",
                    display: "grid",
                    placeItems: "center",
                    background: "#f5f1e8",
                    color: "#111827",
                    fontFamily: "inherit",
                  }}
                >
                  <div
                    style={{
                      padding: 24,
                      borderRadius: 20,
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    Preparando sua experiência...
                  </div>
                </div>
              ) : isAuthed ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Signup
                  onLoggedIn={(accessToken) =>
                    handleLoggedIn(accessToken, { forceDashboard: true })
                  }
                />
              )
            }
          />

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
            <Route path="/chapters" element={<ChaptersPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/network" element={<NetworkPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/plans" element={<PlansPage />} />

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
                <div
                  style={{
                    minHeight: "100vh",
                    display: "grid",
                    placeItems: "center",
                    background: "#f5f1e8",
                    color: "#111827",
                    fontFamily: "inherit",
                  }}
                >
                  <div
                    style={{
                      padding: 24,
                      borderRadius: 20,
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    Preparando sua experiência...
                  </div>
                </div>
              ) : (
                <Navigate to={isAuthed ? "/dashboard" : "/login"} replace />
              )
            }
          />

          <Route
            path="*"
            element={
              !bootstrapped ? (
                <div
                  style={{
                    minHeight: "100vh",
                    display: "grid",
                    placeItems: "center",
                    background: "#f5f1e8",
                    color: "#111827",
                    fontFamily: "inherit",
                  }}
                >
                  <div
                    style={{
                      padding: 24,
                      borderRadius: 20,
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 18px 40px rgba(15,23,42,0.08)",
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    Preparando sua experiência...
                  </div>
                </div>
              ) : (
                <Navigate to={isAuthed ? "/dashboard" : "/login"} replace />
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