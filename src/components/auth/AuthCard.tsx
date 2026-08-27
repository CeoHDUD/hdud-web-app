type Props = {
  children: React.ReactNode;
  ariaLabel?: string;
};

export default function AuthCard({ children, ariaLabel = "Autenticação HDUD" }: Props) {
  return (
    <section className="hdud-auth-card" aria-label={ariaLabel}>
      <div className="hdud-auth-card__shine" aria-hidden="true" />
      <div className="hdud-auth-card__inner-border" aria-hidden="true" />
      <div className="hdud-auth-card__content">{children}</div>
    </section>
  );
}
