// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialAuthLayout.tsx

import React, { type ReactNode } from "react";

type EditorialAuthLayoutProps = {
  children: ReactNode;
  heroTitle?: ReactNode;
  heroText?: ReactNode;
  eyebrow?: ReactNode;
  quotes?: string[];
  showIntro?: boolean;
};

export default function EditorialAuthLayout({
  children,
  eyebrow = "Epicentro Vivo das Histórias Humanas",
  heroTitle = (
    <>
      Toda vida guarda
      <br />
      uma história que o mundo
      <br />
      ainda não ouviu.
    </>
  ),
  heroText = "Um ecossistema vivo onde memórias, capítulos e identidade se organizam em narrativa, legado e valor.",
  quotes = [],
  showIntro = false,
}: EditorialAuthLayoutProps) {
  return (
    <div className="hdud-auth-shell">
      {showIntro ? (
        <div className="hdud-auth-intro" aria-hidden="true">
          <div className="hdud-auth-intro__mark">HDUD</div>
          <div className="hdud-auth-intro__tagline">
            Epicentro Vivo das Histórias Humanas
          </div>
        </div>
      ) : null}

      <div className="hdud-auth-shell__light" aria-hidden="true" />
      <div className="hdud-auth-shell__spiral" aria-hidden="true">
        <svg viewBox="0 0 600 600" width="100%" height="100%">
          <path
            d="M304 302c0-16-13-29-29-29-18 0-33 15-33 33 0 22 18 40 40 40 27 0 49-22 49-49 0-33-27-60-60-60-41 0-74 33-74 74 0 50 41 91 91 91 62 0 112-50 112-112 0-76-62-138-138-138-92 0-166 74-166 166 0 111 90 201 201 201 133 0 241-108 241-241"
            fill="none"
            stroke="currentColor"
            strokeWidth="15"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="hdud-auth-shell__eyebrow">{eyebrow}</div>

      <main className="hdud-auth-layout">
        <section className="hdud-auth-hero" aria-labelledby="hdud-auth-hero-title">
          <div className="hdud-auth-hero__copy">
            <h2 id="hdud-auth-hero-title" className="hdud-auth-hero__title">
              {heroTitle}
            </h2>
            <div className="hdud-auth-hero__rule" aria-hidden="true" />
            <p className="hdud-auth-hero__text">{heroText}</p>
          </div>

          {quotes.length ? (
            <div className="hdud-auth-quotes" aria-hidden="true">
              {quotes.slice(0, 5).map((quote, index) => (
                <blockquote
                  key={`${quote}-${index}`}
                  className={`hdud-auth-quote hdud-auth-quote--${index + 1}`}
                >
                  {quote}
                </blockquote>
              ))}
            </div>
          ) : null}
        </section>

        <section className="hdud-auth-card-zone">{children}</section>
      </main>
    </div>
  );
}
