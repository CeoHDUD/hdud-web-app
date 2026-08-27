// C:\HDUD_DATA\hdud-web-app\src\theme\ThemeProvider.tsx
import React, { createContext, useContext, useMemo, useState } from "react";

export type HdudPalette = "origem" | "editorial" | "noturno" | "jardim-vivo" | "aurora" | "terra";

/**
 * HDUD Design System V4 — Atmosferas Independentes
 *
 * Regra central:
 * - Origem NÃO herda Jardim Vivo.
 * - Jardim Vivo é a única atmosfera orgânica/verde.
 * - Editorial volta como atmosfera própria de leitura longa e manuscrito.
 * - Todas as paletas são irmãs, nunca pai/filho.
 */
const STORAGE_KEY = "HDUD_PALETTE";
const LEGACY_THEME_KEY = "hdud_theme";

type ThemeCtx = {
  palette: HdudPalette;
  setPalette: (p: HdudPalette) => void;
  palettes: { id: HdudPalette; label: string; description: string }[];
};

const ThemeContext = createContext<ThemeCtx | null>(null);

function isValidPalette(p: any): p is HdudPalette {
  return (
    p === "origem" ||
    p === "editorial" ||
    p === "noturno" ||
    p === "jardim-vivo" ||
    p === "aurora" ||
    p === "terra"
  );
}

export function setHdudPalette(value: HdudPalette, opts?: { persist?: boolean }) {
  const persist = opts?.persist !== false;

  try {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-hdud-palette", value);
      document.documentElement.setAttribute("data-theme", value === "noturno" ? "dark" : "light");
    }
  } catch {
    // ignore
  }

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      localStorage.setItem(LEGACY_THEME_KEY, value === "noturno" ? "dark" : "light");
    } catch {
      // ignore
    }
  }
}

function normalizeInitialPalette(): HdudPalette {
  try {
    const p = (localStorage.getItem(STORAGE_KEY) || "").trim();
    if (isValidPalette(p)) return p;

    const legacy = (localStorage.getItem(LEGACY_THEME_KEY) || "").trim().toLowerCase();
    if (legacy === "dark") return "noturno";
    if (legacy === "light") return "origem";
  } catch {
    // ignore
  }

  return "origem";
}

export function HdudThemeProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPaletteState] = useState<HdudPalette>(() => {
    const initial = normalizeInitialPalette();
    setHdudPalette(initial, { persist: false });
    return initial;
  });

  const palettes = useMemo(
    () => [
      {
        id: "origem" as const,
        label: "Origem",
        description: "A atmosfera oficial da HDUD. Onde cada memória encontra seu primeiro capítulo.",
      },
      {
        id: "jardim-vivo" as const,
        label: "Jardim Vivo",
        description: "Humano, orgânico, calor inteligente. Memórias que florescem com presença.",
      },
      {
        id: "editorial" as const,
        label: "Editorial",
        description: "Manuscrito, livro e leitura longa. A concentração silenciosa do autor.",
      },
      {
        id: "aurora" as const,
        label: "Aurora",
        description: "Criativo, sensível e narrativo. A luz emocional da jornada do autor.",
      },
      {
        id: "terra" as const,
        label: "Terra",
        description: "Raiz, cultura e ancestralidade. A força da origem que permanece.",
      },
      {
        id: "noturno" as const,
        label: "Noturno",
        description: "Profundo, intelectual e contemplativo. Uma biblioteca viva em azul profundo.",
      },
    ],
    []
  );

  const setPalette = (p: HdudPalette) => {
    setPaletteState(p);
    setHdudPalette(p, { persist: true });
  };

  const value = useMemo<ThemeCtx>(() => ({ palette, setPalette, palettes }), [palette, palettes]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useHdudTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useHdudTheme must be used within HdudThemeProvider");
  return ctx;
}
