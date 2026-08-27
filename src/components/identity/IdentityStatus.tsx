import React from "react";

type Tone = "success" | "danger" | "warn" | "notice";

type Props = { children: React.ReactNode; tone?: Tone; className?: string };

export default function IdentityStatus({ children, tone = "notice", className = "" }: Props) {
  const toneClass = tone === "danger" ? "hdud-alert-danger" : tone === "success" ? "hdud-alert-success" : tone === "warn" ? "hdud-alert-warn" : "";
  return (
    <div className={`hdud-alert ${toneClass} hdud-identity-status ${className}`.trim()} role={tone === "danger" ? "alert" : "status"} aria-live={tone === "danger" ? "assertive" : "polite"}>
      {children}
    </div>
  );
}
