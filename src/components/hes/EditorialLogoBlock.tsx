// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialLogoBlock.tsx

import React, { type ReactNode } from "react";

type EditorialLogoBlockProps = {
  title?: ReactNode;
  subtitle?: ReactNode;
  compact?: boolean;
};

export default function EditorialLogoBlock({
  title = (
    <>
      Entre para continuar
      <br />
      escrevendo sua história.
    </>
  ),
  subtitle = "Histórias de um Desconhecido até então",
  compact = false,
}: EditorialLogoBlockProps) {
  return (
    <header
      className={`hdud-hes-logo-block ${
        compact ? "hdud-hes-logo-block--compact" : ""
      }`.trim()}
    >
      <div className="hdud-hes-logo-block__orb" aria-hidden="true">
        <img
          src="/logo_hdud.png"
          alt=""
          draggable={false}
          className="hdud-hes-logo-block__image"
        />
      </div>

      <div className="hdud-hes-logo-block__ornament" aria-hidden="true">
        <span />
        <i />
        <span />
      </div>

      <h1 className="hdud-hes-logo-block__title">{title}</h1>
      {subtitle ? (
        <p className="hdud-hes-logo-block__subtitle">{subtitle}</p>
      ) : null}
    </header>
  );
}
