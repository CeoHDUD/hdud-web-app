import type { AuthFeedbackTone } from "./types";

type Props = {
  children: React.ReactNode;
  tone?: AuthFeedbackTone;
};

export default function AuthFeedback({ children, tone = "notice" }: Props) {
  return (
    <div
      className={`hdud-auth-feedback hdud-auth-feedback--${tone}`}
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      {children}
    </div>
  );
}
