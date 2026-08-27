// C:\HDUD_DATA\hdud-web-app\src\context\AuthContext.tsx

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type AuthProfile = Record<string, any> | null;

type AuthContextValue = {
  token: string | null;
  refreshToken: string | null;
  profile: AuthProfile;
  isAuthenticated: boolean;
  isHydrated: boolean; // 🔥 NOVO
  setAuth: (accessToken: string, profile?: AuthProfile, refreshToken?: string | null) => void;
  setProfile: (profile: AuthProfile) => void;
  logout: () => void;
  reloadFromStorage: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readToken(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

function readRefreshToken(): string | null {
  return localStorage.getItem("hdud_refresh_token") || localStorage.getItem("refresh_token") || null;
}

function readProfile(): AuthProfile {
  try {
    const raw = localStorage.getItem("HDUD_PROFILE");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistToken(accessToken: string) {
  const token = String(accessToken || "").trim();
  if (!token) return;

  localStorage.setItem("hdud_access_token", token);
  localStorage.setItem("HDUD_TOKEN", token);
  localStorage.setItem("access_token", token);
  localStorage.setItem("token", token);
}

function persistRefreshToken(refreshToken?: string | null) {
  const token = String(refreshToken || "").trim();
  if (!token) {
    localStorage.removeItem("hdud_refresh_token");
    localStorage.removeItem("refresh_token");
    return;
  }

  localStorage.setItem("hdud_refresh_token", token);
  localStorage.setItem("refresh_token", token);
}

function persistProfile(profile?: AuthProfile) {
  if (!profile) {
    localStorage.removeItem("HDUD_PROFILE");
    localStorage.removeItem("HDUD_SESSION_CONTEXT");
    return;
  }

  localStorage.setItem("HDUD_PROFILE", JSON.stringify(profile));
  const sessionContext = String((profile as any)?.session_context || "").trim().toUpperCase();
  if (sessionContext) localStorage.setItem("HDUD_SESSION_CONTEXT", sessionContext);
  else localStorage.removeItem("HDUD_SESSION_CONTEXT");

  // OPERATOR não é AUTHOR. Elimina qualquer identidade autoral residual da sessão anterior.
  if (sessionContext === "OPERATOR") {
    localStorage.removeItem("author_id");
    localStorage.removeItem("HDUD_AUTHOR_ID");
  }
}

function clearAuthStorage() {
  [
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
  ].forEach((key) => localStorage.removeItem(key));
}

function emitAuthChanged() {
  try {
    window.dispatchEvent(new Event("hdud:auth-changed"));
  } catch {}
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [profile, setProfileState] = useState<AuthProfile>(null);
  const [isHydrated, setIsHydrated] = useState(false); // 🔥 CRÍTICO

  function reloadFromStorage() {
    setToken(readToken());
    setRefreshToken(readRefreshToken());
    setProfileState(readProfile());
  }

  function setAuth(accessToken: string, nextProfile?: AuthProfile, nextRefreshToken?: string | null) {
    persistToken(accessToken);
    persistRefreshToken(nextRefreshToken);
    persistProfile(nextProfile ?? null);

    setToken(String(accessToken || "").trim() || null);
    setRefreshToken(String(nextRefreshToken || "").trim() || null);
    setProfileState(nextProfile ?? null);

    emitAuthChanged();
  }

  function setProfile(nextProfile: AuthProfile) {
    persistProfile(nextProfile);
    setProfileState(nextProfile);
    emitAuthChanged();
  }

  function logout() {
    clearAuthStorage();
    setToken(null);
    setRefreshToken(null);
    setProfileState(null);
    emitAuthChanged();
  }

  // 🔥 REHYDRATE CONTROLADO (ESSA É A CORREÇÃO)
  useEffect(() => {
    reloadFromStorage();
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (
        e.key === "HDUD_PROFILE" ||
        e.key === "hdud_access_token" ||
        e.key === "HDUD_TOKEN" ||
        e.key === "access_token" ||
        e.key === "token" ||
        e.key === "refresh_token" ||
        e.key === "hdud_refresh_token"
      ) {
        reloadFromStorage();
      }
    }

    function onAuthChanged() {
      reloadFromStorage();
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener("hdud:auth-changed", onAuthChanged);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("hdud:auth-changed", onAuthChanged);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      refreshToken,
      profile,
      isAuthenticated: !!token,
      isHydrated, // 🔥
      setAuth,
      setProfile,
      logout,
      reloadFromStorage,
    }),
    [token, refreshToken, profile, isHydrated]
  );

  // 🔥 BLOQUEIO DE RENDER (EVITA BUG QUE VOCÊ MOSTROU)
  if (!isHydrated) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}