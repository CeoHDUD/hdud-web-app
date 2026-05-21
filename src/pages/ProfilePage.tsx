// C:\HDUD_DATA\hdud-web-app\src\pages\ProfilePage.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";
import { apiGet, apiPut, ApiError } from "../lib/api";

type MeProfile = {
  author_id: number;
  email: string | null;
  name_public: string | null;
  bio_short: string | null;
  location: string | null;
  avatar_url: string | null;
};

type AvatarCheckState = "idle" | "checking" | "ok" | "fail";
type BadgeTone = "neutral" | "ok" | "warn";

function norm(v: string): string | null {
  const s = (v ?? "").trim();
  return s.length ? s : null;
}

function toAbsoluteCdnUrl(v: string): string {
  const s = (v ?? "").trim();
  if (!s) return "";

  const lower = s.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "false") return "";

  if (/^https?:\/\/.+/i.test(s)) {
    return s
      .replace("http://localhost", "http://127.0.0.1")
      .replace("https://localhost", "https://127.0.0.1");
  }

  const API_BASE_URL =
    (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000";

  if (s.startsWith("/cdn/")) {
    return `${API_BASE_URL.replace("localhost", "127.0.0.1")}${s}`;
  }

  if (s.startsWith("/")) {
    return `${API_BASE_URL.replace("localhost", "127.0.0.1")}${s}`;
  }

  return "";
}

function getAnyToken(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

function initialsFromName(value: string) {
  const parts = String(value || "").trim().split(/\s+/).filter(Boolean);
  const a = (parts[0]?.[0] || "A").toUpperCase();
  const b = (parts[1]?.[0] || parts[0]?.[1] || "N").toUpperCase();
  return `${a}${b}`.slice(0, 2);
}

function badgeStyle(tone: BadgeTone): React.CSSProperties {
  if (tone === "ok") {
    return {
      border: "1px solid var(--hdud-success-border)",
      background: "var(--hdud-success-bg)",
    };
  }

  if (tone === "warn") {
    return {
      border: "1px solid var(--hdud-warn-border)",
      background: "var(--hdud-warn-bg)",
    };
  }

  return {
    border: "1px solid var(--hdud-border)",
    background: "color-mix(in srgb, var(--hdud-surface-2) 92%, transparent)",
  };
}

function FieldLabel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="hdud-profile-field">
      <div className="hdud-profile-field-head">
        <span>{title}</span>
        {hint ? <small>{hint}</small> : null}
      </div>
      {children}
    </label>
  );
}

function StatusMessage({
  kind,
  children,
}: {
  kind: "success" | "danger" | "warn";
  children: React.ReactNode;
}) {
  const cls =
    kind === "success"
      ? "hdud-alert hdud-alert-success"
      : kind === "danger"
        ? "hdud-alert hdud-alert-danger"
        : "hdud-alert hdud-alert-warn";

  return <div className={cls}>{children}</div>;
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const [profile, setProfile] = useState<MeProfile | null>(null);

  const [namePublic, setNamePublic] = useState("");
  const [bioShort, setBioShort] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [avatarCheck, setAvatarCheck] = useState<AvatarCheckState>("idle");
  const [avatarHint, setAvatarHint] = useState<string | null>(null);

  const initialRef = useRef<{
    namePublic: string;
    bioShort: string;
    location: string;
    avatarUrl: string;
  } | null>(null);

  const mountedRef = useRef(true);
  const avatarCheckSeq = useRef(0);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty = useMemo(() => {
    const ini = initialRef.current;
    if (!ini) return false;

    return (
      namePublic !== ini.namePublic ||
      bioShort !== ini.bioShort ||
      location !== ini.location
    );
  }, [namePublic, bioShort, location]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("hdud:dirty", {
        detail: {
          dirty,
          source: "profile",
          message: "Você tem alterações não salvas no Perfil. Deseja sair sem salvar?",
        },
      })
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent("hdud:dirty", {
          detail: { dirty: false, source: "profile" },
        })
      );
    };
  }, [dirty]);

  async function checkAvatar(url: string) {
    const seq = ++avatarCheckSeq.current;
    const raw = (url ?? "").trim();

    if (!mountedRef.current) return;

    setAvatarHint(null);

    if (!raw) {
      setAvatarCheck("idle");
      return;
    }

    const u = toAbsoluteCdnUrl(raw);

    if (!u) {
      setAvatarCheck("fail");
      setAvatarHint("URL de avatar inválida ou incompleta.");
      return;
    }

    setAvatarCheck("checking");

    await new Promise<void>((resolve) => {
      const img = new Image();

      const t = window.setTimeout(() => {
        if (!mountedRef.current) return resolve();
        if (seq !== avatarCheckSeq.current) return resolve();

        setAvatarCheck("fail");
        setAvatarHint("Timeout ao carregar a imagem.");
        resolve();
      }, 6000);

      const cleanup = () => {
        window.clearTimeout(t);
        img.onload = null;
        img.onerror = null;
        resolve();
      };

      img.onload = () => {
        if (!mountedRef.current) return cleanup();
        if (seq !== avatarCheckSeq.current) return cleanup();

        setAvatarCheck("ok");
        cleanup();
      };

      img.onerror = () => {
        if (!mountedRef.current) return cleanup();
        if (seq !== avatarCheckSeq.current) return cleanup();

        setAvatarCheck("fail");
        setAvatarHint("Não consegui carregar o avatar.");
        cleanup();
      };

      img.src = u;
    });
  }

  async function load(cancelled: { current: boolean }) {
    setLoading(true);
    setError(null);
    setStatus(null);

    try {
      const me = await apiGet<MeProfile>("/me/profile");
      if (cancelled.current) return;

      setProfile(me);

      const np = me.name_public ?? "";
      const bs = me.bio_short ?? "";
      const lc = me.location ?? "";
      const av = me.avatar_url ?? "";

      setNamePublic(np);
      setBioShort(bs);
      setLocation(lc);
      setAvatarUrl(av);

      initialRef.current = {
        namePublic: np,
        bioShort: bs,
        location: lc,
        avatarUrl: av,
      };

      setAvatarCheck("idle");
      setAvatarHint(null);

      if (av?.trim()) {
        void checkAvatar(av);
      }
    } catch (e: any) {
      if (cancelled.current) return;

      if (e instanceof ApiError) {
        setError(e.message || `Erro HTTP ${e.status}`);
      } else {
        setError("Falha ao carregar perfil.");
      }
    } finally {
      if (cancelled.current) return;
      setLoading(false);
    }
  }

  useEffect(() => {
    const cancelled = { current: false };
    void load(cancelled);

    return () => {
      cancelled.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
    async function onSave() {
    if (!profile) return;

    setSaving(true);
    setError(null);
    setStatus(null);

    try {
      const payload = {
        name_public: norm(namePublic),
        bio_short: norm(bioShort),
        location: norm(location),
      };

      await apiPut("/me/profile", payload);

      const cancelled = { current: false };
      await load(cancelled);

      window.dispatchEvent(new CustomEvent("hdud:profile-updated"));

      setStatus("Perfil atualizado com sucesso.");
      setTimeout(() => setStatus(null), 1800);
    } catch (e: any) {
      if (e instanceof ApiError) {
        setError(e.message || `Erro HTTP ${e.status}`);
      } else {
        setError("Falha ao salvar perfil.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onUploadAvatar() {
    setUploadError(null);
    setStatus(null);

    if (!selectedFile) {
      setUploadError("Selecione um arquivo primeiro.");
      return;
    }

    const token = getAnyToken();

    if (!token) {
      setUploadError("Não autenticado. Faça login novamente.");
      return;
    }

    const API_BASE =
      (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000";

    try {
      setUploading(true);

      const form = new FormData();
      form.append("file", selectedFile);

      const res = await fetch(`${API_BASE}/me/avatar`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: form,
      });

      const text = await res.text();

      let data: any = null;

      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }

      if (!res.ok) {
        const msg = data?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const newUrl =
        (data?.avatar_url && String(data.avatar_url).trim()) || "";

      if (!newUrl) {
        throw new Error("Upload OK, mas avatar_url não retornou.");
      }

      setAvatarUrl(newUrl);

      setAvatarCheck("idle");
      setAvatarHint(null);

      void checkAvatar(newUrl);

      window.dispatchEvent(new CustomEvent("hdud:profile-updated"));

      const cancelled = { current: false };
      await load(cancelled);

      setStatus("Avatar atualizado.");
      setTimeout(() => setStatus(null), 1800);

      setSelectedFile(null);
    } catch (e: any) {
      setUploadError(e?.message || "Falha no upload do avatar.");
    } finally {
      setUploading(false);
    }
  }

  function onReset() {
    const ini = initialRef.current;
    if (!ini) return;

    setNamePublic(ini.namePublic);
    setBioShort(ini.bioShort);
    setLocation(ini.location);

    setError(null);
    setStatus(null);
    setUploadError(null);
    setSelectedFile(null);
  }

  const displayName =
    (profile?.name_public ?? "").trim() ||
    (namePublic ?? "").trim() ||
    "Autor";

  const emailLine =
    loading
      ? "Carregando..."
      : profile?.email
        ? profile.email
        : "—";

  const canEdit = !loading && !!profile;

  const avatarBadge = useMemo(() => {
    if (!avatarUrl?.trim()) {
      return {
        text: "Sem avatar",
        tone: "neutral" as BadgeTone,
      };
    }

    if (avatarCheck === "checking") {
      return {
        text: "Validando",
        tone: "neutral" as BadgeTone,
      };
    }

    if (avatarCheck === "ok") {
      return {
        text: "Avatar ativo",
        tone: "ok" as BadgeTone,
      };
    }

    if (avatarCheck === "fail") {
      return {
        text: "Falha",
        tone: "warn" as BadgeTone,
      };
    }

    return {
      text: "—",
      tone: "neutral" as BadgeTone,
    };
  }, [avatarUrl, avatarCheck]);

  const avatarAbsolute =
    avatarUrl?.trim()
      ? toAbsoluteCdnUrl(avatarUrl)
      : "";

  const avatarPreview = avatarAbsolute || "";

  const profileLocation =
    String(location || profile?.location || "").trim();

  const profileBio =
    String(bioShort || profile?.bio_short || "").trim();

  const heroManifest =
    profileBio ||
    "Transformando experiências em narrativa viva dentro da HDUD.";

  const ui = {
    page: {
      width: "100%",
      maxWidth: 1180,
      margin: "0 auto",
      padding: "8px 0 42px",
      overflowX: "hidden",
    } as React.CSSProperties,

    hero: {
      position: "relative",
      overflow: "hidden",
      borderRadius: 30,
      border: "1px solid var(--hdud-border)",
      background:
        `
          radial-gradient(
            900px 480px at 12% 18%,
            rgba(120,90,255,0.12),
            transparent 60%
          ),
          radial-gradient(
            800px 400px at 88% 12%,
            rgba(46,160,90,0.08),
            transparent 64%
          ),
          linear-gradient(
            180deg,
            rgba(255,255,255,0.96) 0%,
            rgba(250,248,242,0.98) 100%
          )
        `,
      boxShadow: "0 24px 70px rgba(15,23,42,0.10)",
      padding: "28px",
      marginBottom: 18,
    } as React.CSSProperties,

    heroNoise: {
      position: "absolute",
      inset: 0,
      opacity: 0.06,
      pointerEvents: "none",
      background:
        `
          repeating-linear-gradient(
            0deg,
            rgba(15,23,42,0.08),
            rgba(15,23,42,0.08) 1px,
            transparent 2px,
            transparent 7px
          )
        `,
    } as React.CSSProperties,

    heroContent: {
      position: "relative",
      zIndex: 1,
      display: "grid",
      gridTemplateColumns: "160px minmax(0,1fr) auto",
      gap: 24,
      alignItems: "center",
    } as React.CSSProperties,

    heroAvatarWrap: {
      position: "relative",
      width: 160,
      height: 160,
      borderRadius: 36,
      overflow: "hidden",
      border: "1px solid rgba(255,255,255,0.55)",
      background: "rgba(255,255,255,0.72)",
      boxShadow:
        `
          0 24px 70px rgba(15,23,42,0.18),
          inset 0 1px 0 rgba(255,255,255,0.72)
        `,
      flexShrink: 0,
    } as React.CSSProperties,

    heroAvatarGlow: {
      position: "absolute",
      inset: -14,
      borderRadius: 44,
      background:
        "radial-gradient(circle, rgba(124,58,237,0.18) 0%, rgba(124,58,237,0) 72%)",
      filter: "blur(14px)",
      zIndex: 0,
      pointerEvents: "none",
    } as React.CSSProperties,

    heroAvatar: {
      position: "relative",
      zIndex: 1,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block",
    } as React.CSSProperties,

    heroInitials: {
      width: "100%",
      height: "100%",
      display: "grid",
      placeItems: "center",
      fontWeight: 950,
      fontSize: 44,
      letterSpacing: "-0.04em",
      color: "var(--hdud-text)",
    } as React.CSSProperties,

    eyebrow: {
      fontSize: 11,
      fontWeight: 950,
      letterSpacing: 1.4,
      textTransform: "uppercase",
      opacity: 0.56,
      marginBottom: 8,
    } as React.CSSProperties,

    heroTitle: {
      margin: 0,
      fontSize: 54,
      lineHeight: 0.92,
      letterSpacing: "-0.06em",
      fontWeight: 950,
      maxWidth: 760,
    } as React.CSSProperties,

    heroMeta: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      flexWrap: "wrap",
      marginTop: 16,
    } as React.CSSProperties,

    metaPill: {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      borderRadius: 999,
      border: "1px solid var(--hdud-border)",
      background: "rgba(255,255,255,0.56)",
      padding: "8px 14px",
      fontSize: 12,
      fontWeight: 900,
      backdropFilter: "blur(12px)",
    } as React.CSSProperties,

    manifesto: {
      marginTop: 22,
      fontSize: 17,
      lineHeight: 1.7,
      maxWidth: 780,
      color: "rgba(15,23,42,0.78)",
      fontWeight: 650,
    } as React.CSSProperties,

    heroActions: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      alignItems: "stretch",
      minWidth: 180,
    } as React.CSSProperties,
	    heroActionHint: {
      fontSize: 11,
      fontWeight: 800,
      color: "var(--hdud-muted)",
      textAlign: "center",
      lineHeight: 1.35,
    } as React.CSSProperties,

    layout: {
      display: "grid",
      gridTemplateColumns: "minmax(0, 1.12fr) minmax(320px, 0.88fr)",
      gap: 16,
      alignItems: "start",
    } as React.CSSProperties,

    card: {
      borderRadius: 24,
      border: "1px solid var(--hdud-border)",
      background: "var(--hdud-card)",
      boxShadow: "var(--hdud-shadow-1)",
      padding: 18,
      minWidth: 0,
      overflow: "hidden",
    } as React.CSSProperties,

    cardSoft: {
      borderRadius: 24,
      border: "1px solid var(--hdud-border)",
      background:
        "linear-gradient(180deg, var(--hdud-surface), var(--hdud-surface-2))",
      boxShadow: "var(--hdud-shadow-1)",
      padding: 18,
      minWidth: 0,
      overflow: "hidden",
    } as React.CSSProperties,

    sectionHead: {
      display: "flex",
      justifyContent: "space-between",
      gap: 12,
      alignItems: "flex-start",
      marginBottom: 16,
    } as React.CSSProperties,

    sectionTitle: {
      margin: 0,
      fontSize: 18,
      fontWeight: 950,
      letterSpacing: "-0.03em",
    } as React.CSSProperties,

    sectionText: {
      margin: "6px 0 0",
      color: "var(--hdud-muted)",
      fontSize: 12,
      lineHeight: 1.55,
      fontWeight: 750,
    } as React.CSSProperties,

    formGrid: {
      display: "grid",
      gap: 14,
    } as React.CSSProperties,

    identityPreview: {
      borderRadius: 20,
      border: "1px solid var(--hdud-border)",
      background:
        "radial-gradient(600px 220px at 0% 0%, var(--hdud-accent-bg), transparent 60%), var(--hdud-surface-2)",
      padding: 16,
      marginTop: 16,
    } as React.CSSProperties,

    quote: {
      margin: 0,
      fontSize: 18,
      lineHeight: 1.62,
      fontWeight: 800,
      letterSpacing: "-0.02em",
    } as React.CSSProperties,

    quoteMeta: {
      marginTop: 12,
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      alignItems: "center",
    } as React.CSSProperties,

    avatarStage: {
      display: "grid",
      gap: 14,
    } as React.CSSProperties,

    avatarPreviewShell: {
      borderRadius: 28,
      border: "1px solid var(--hdud-border)",
      background:
        "radial-gradient(500px 260px at 50% 0%, var(--hdud-accent-bg), transparent 62%), var(--hdud-surface-2)",
      padding: 16,
      display: "grid",
      placeItems: "center",
    } as React.CSSProperties,

    avatarPreviewBox: {
      width: 190,
      height: 190,
      borderRadius: 42,
      border: "1px solid rgba(255,255,255,0.64)",
      background: "rgba(255,255,255,0.62)",
      overflow: "hidden",
      display: "grid",
      placeItems: "center",
      fontSize: 48,
      fontWeight: 950,
      boxShadow: "0 24px 70px rgba(15,23,42,0.14)",
    } as React.CSSProperties,

    uploadBox: {
      borderRadius: 18,
      border: "1px solid var(--hdud-border)",
      background: "var(--hdud-surface)",
      padding: 14,
      display: "grid",
      gap: 12,
    } as React.CSSProperties,

    buttonRow: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      alignItems: "center",
    } as React.CSSProperties,

    metadataGrid: {
      display: "grid",
      gap: 10,
      marginTop: 14,
    } as React.CSSProperties,

    metaLine: {
      borderRadius: 14,
      border: "1px solid var(--hdud-border)",
      background: "var(--hdud-surface-2)",
      padding: "11px 12px",
      fontSize: 12,
      lineHeight: 1.45,
      fontWeight: 750,
      color: "var(--hdud-muted)",
      overflowWrap: "anywhere",
    } as React.CSSProperties,

    preferenceGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      gap: 10,
      marginTop: 14,
    } as React.CSSProperties,

    preferenceTile: {
      borderRadius: 18,
      border: "1px solid var(--hdud-border)",
      background: "var(--hdud-surface-2)",
      padding: 14,
      minHeight: 96,
    } as React.CSSProperties,

    preferenceKicker: {
      fontSize: 10,
      fontWeight: 950,
      textTransform: "uppercase",
      letterSpacing: 1.1,
      opacity: 0.52,
      marginBottom: 6,
    } as React.CSSProperties,

    preferenceTitle: {
      fontSize: 13,
      fontWeight: 950,
      lineHeight: 1.25,
    } as React.CSSProperties,

    mobileStyle: `
      .hdud-profile-field {
        display: grid;
        gap: 7px;
        min-width: 0;
      }

      .hdud-profile-field-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
      }

      .hdud-profile-field-head span {
        font-size: 12px;
        font-weight: 950;
        color: var(--hdud-text);
      }

      .hdud-profile-field-head small {
        font-size: 11px;
        font-weight: 800;
        color: var(--hdud-muted);
      }

      .hdud-profile-input,
      .hdud-profile-textarea {
        width: 100%;
        border: 1px solid var(--hdud-border);
        background: var(--hdud-surface-2);
        color: var(--hdud-text);
        border-radius: 15px;
        padding: 12px 13px;
        font-size: 13px;
        outline: none;
        box-sizing: border-box;
        min-width: 0;
        transition: border-color 120ms ease, box-shadow 120ms ease, background 120ms ease;
      }

      .hdud-profile-textarea {
        min-height: 128px;
        resize: vertical;
        line-height: 1.55;
      }

      .hdud-profile-input:focus,
      .hdud-profile-textarea:focus {
        border-color: var(--hdud-accent-border);
        box-shadow: var(--hdud-focus-shadow);
      }

      @media (max-width: 1100px) {
        .hdud-profile-hero-content {
          grid-template-columns: 132px minmax(0, 1fr) !important;
        }

        .hdud-profile-hero-actions {
          grid-column: 1 / -1 !important;
          flex-direction: row !important;
          justify-content: flex-start !important;
        }

        .hdud-profile-hero-avatar-wrap {
          width: 132px !important;
          height: 132px !important;
          border-radius: 32px !important;
        }

        .hdud-profile-hero-title {
          font-size: 42px !important;
        }

        .hdud-profile-layout {
          grid-template-columns: minmax(0, 1fr) !important;
        }

        .hdud-profile-preferences {
          grid-template-columns: minmax(0, 1fr) !important;
        }
      }

      @media (max-width: 720px) {
        .hdud-profile-hero {
          padding: 18px !important;
          border-radius: 24px !important;
        }

        .hdud-profile-hero-content {
          grid-template-columns: minmax(0, 1fr) !important;
        }

        .hdud-profile-hero-avatar-wrap {
          width: 118px !important;
          height: 118px !important;
        }

        .hdud-profile-hero-title {
          font-size: 34px !important;
          line-height: 0.98 !important;
        }
      }
    `,
  };

  return (
    <div className="hdud-page" style={ui.page}>
      <style>{ui.mobileStyle}</style>

      <section className="hdud-profile-hero" style={ui.hero}>
        <div style={ui.heroNoise} />

        <div className="hdud-profile-hero-content" style={ui.heroContent}>
          <div style={{ position: "relative" }}>
            <div style={ui.heroAvatarGlow} />
            <div className="hdud-profile-hero-avatar-wrap" style={ui.heroAvatarWrap}>
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={displayName}
                  style={ui.heroAvatar}
                />
              ) : (
                <div style={ui.heroInitials}>{initialsFromName(displayName)}</div>
              )}
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={ui.eyebrow}>Perfil do autor HDUD</div>

            <h1 className="hdud-profile-hero-title" style={ui.heroTitle}>
              {displayName}
            </h1>

            <div style={ui.heroMeta}>
              <span style={ui.metaPill}>Autor vivo</span>
              {profileLocation ? <span style={ui.metaPill}>{profileLocation}</span> : null}
              <span style={ui.metaPill}>{emailLine}</span>
            </div>

            <div style={ui.manifesto}>{heroManifest}</div>
          </div>

          <div className="hdud-profile-hero-actions" style={ui.heroActions}>
            <button
              className="hdud-btn"
              onClick={onReset}
              disabled={!dirty || saving || loading}
              title="Desfazer alterações não salvas"
            >
              Desfazer
            </button>

            <button
              className="hdud-btn hdud-btn-primary"
              onClick={onSave}
              disabled={saving || loading || !dirty}
              title="Salvar perfil"
            >
              {saving ? "Salvando..." : "Salvar perfil"}
            </button>

            <div style={ui.heroActionHint}>
              {dirty ? "Alterações pendentes no cartão vivo." : "Presença sincronizada."}
            </div>
          </div>
        </div>
      </section>

      {error ? <StatusMessage kind="danger">{error}</StatusMessage> : null}
      {uploadError ? <StatusMessage kind="danger">{uploadError}</StatusMessage> : null}
      {!error && !uploadError && status ? (
        <StatusMessage kind="success">{status}</StatusMessage>
      ) : null}

      {loading ? (
        <section style={ui.card}>Carregando presença do autor...</section>
      ) : (
        <div className="hdud-profile-layout" style={ui.layout}>
          <main style={ui.card}>
            <div style={ui.sectionHead}>
              <div>
                <div style={ui.eyebrow}>Identidade pública</div>
                <h2 style={ui.sectionTitle}>A forma como sua história encontra o mundo</h2>
                <p style={ui.sectionText}>
                  Nome, localização e bio formam a camada pública da sua presença narrativa.
                </p>
              </div>
            </div>

            <div style={ui.formGrid}>
              <FieldLabel title="Nome público" hint="assinatura autoral">
                <input
                  className="hdud-profile-input"
                  value={namePublic}
                  onChange={(e) => setNamePublic(e.target.value)}
                  placeholder="Ex.: Alexandre Neves"
                  maxLength={120}
                  disabled={!canEdit}
                />
              </FieldLabel>

              <FieldLabel title="Bio manifesto" hint={`${bioShort.length}/280`}>
                <textarea
                  className="hdud-profile-textarea"
                  value={bioShort}
                  onChange={(e) => setBioShort(e.target.value)}
                  placeholder="Escreva uma frase com presença: quem é o autor por trás das histórias?"
                  maxLength={280}
                  rows={5}
                  disabled={!canEdit}
                />
              </FieldLabel>

              <FieldLabel title="Localização" hint="metadata discreta">
                <input
                  className="hdud-profile-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex.: Rio de Janeiro, BR"
                  maxLength={120}
                  disabled={!canEdit}
                />
              </FieldLabel>
            </div>

            <div style={ui.identityPreview}>
              <div style={ui.eyebrow}>Prévia editorial</div>
              <p style={ui.quote}>
                “{heroManifest}”
              </p>
              <div style={ui.quoteMeta}>
                <span style={ui.metaPill}>{displayName}</span>
                {profileLocation ? <span style={ui.metaPill}>{profileLocation}</span> : null}
                <span style={ui.metaPill}>
                  {dirty ? "em edição" : "publicamente consistente"}
                </span>
              </div>
            </div>

            <section style={{ marginTop: 16 }}>
              <div style={ui.eyebrow}>Preferências narrativas</div>
              <h2 style={ui.sectionTitle}>Camadas futuras da identidade</h2>
              <p style={ui.sectionText}>
                Este bloco prepara a experiência para tom, presença e descoberta narrativa sem criar dados falsos.
              </p>

              <div className="hdud-profile-preferences" style={ui.preferenceGrid}>
                <div style={ui.preferenceTile}>
                  <div style={ui.preferenceKicker}>Tom</div>
                  <div style={ui.preferenceTitle}>Editorial, humano e autobiográfico</div>
                </div>

                <div style={ui.preferenceTile}>
                  <div style={ui.preferenceKicker}>Presença</div>
                  <div style={ui.preferenceTitle}>Autor reconhecível no ecossistema</div>
                </div>

                <div style={ui.preferenceTile}>
                  <div style={ui.preferenceKicker}>Distribuição</div>
                  <div style={ui.preferenceTitle}>Perfil conectado ao feed e à narrativa</div>
                </div>
              </div>
            </section>
          </main>

          <aside style={ui.cardSoft}>
            <div style={ui.sectionHead}>
              <div>
                <div style={ui.eyebrow}>Avatar & presença</div>
                <h2 style={ui.sectionTitle}>Imagem do autor</h2>
                <p style={ui.sectionText}>
                  A imagem visual do autor é entregue pela CDN e refletida no Shell da HDUD.
                </p>
              </div>

              <span
                style={{
                  ...ui.metaPill,
                  ...badgeStyle(avatarBadge.tone),
                }}
              >
                {avatarBadge.text}
              </span>
            </div>

            <div style={ui.avatarStage}>
              <div style={ui.avatarPreviewShell}>
                <div style={ui.avatarPreviewBox}>
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt={displayName}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : (
                    initialsFromName(displayName)
                  )}
                </div>
              </div>

              <div style={ui.uploadBox}>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={!canEdit || uploading || saving || loading}
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setSelectedFile(f);
                    setUploadError(null);
                    setStatus(null);
                  }}
                  style={{ maxWidth: "100%" }}
                />

                <div style={ui.buttonRow}>
                  <button
                    className="hdud-btn hdud-btn-primary"
                    type="button"
                    onClick={onUploadAvatar}
                    disabled={!canEdit || uploading || !selectedFile}
                    title="Enviar avatar para o servidor"
                  >
                    {uploading ? "Enviando..." : "Enviar avatar"}
                  </button>

                  <button
                    className="hdud-btn"
                    type="button"
                    disabled={!canEdit || saving || loading}
                    onClick={() => checkAvatar(avatarUrl)}
                    title="Validar se o avatar carrega"
                  >
                    Validar
                  </button>
                </div>

                <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 750 }}>
                  {avatarHint ||
                    "Use PNG, JPG ou WEBP. O backend mantém a URL canônica e o AppShell reflete a atualização."}
                </div>
              </div>
            </div>

            <div style={ui.metadataGrid}>
              <div style={ui.metaLine}>
                <strong>Email:</strong> {emailLine}
              </div>

              <div style={ui.metaLine}>
                <strong>URL canônica:</strong>{" "}
                <code>/cdn/avatars/&lt;authorId&gt;/avatar</code>
              </div>

              <div style={ui.metaLine}>
                <strong>Avatar atual:</strong>{" "}
                <code>
                  {avatarUrl?.trim()
                    ? avatarAbsolute || "(inválido)"
                    : "Nenhum avatar enviado ainda."}
                </code>
              </div>

              <div style={ui.metaLine}>
                <strong>Status:</strong>{" "}
                {dirty ? "alterações pendentes no perfil" : "perfil sincronizado"}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}