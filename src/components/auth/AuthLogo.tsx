type Props = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
};

export default function AuthLogo({ title, subtitle }: Props) {
  return (
    <header className="hdud-auth-logo">
      <div className="hdud-auth-logo__orb">
        <img src="/logo_hdud.png" alt="HDUD" draggable={false} />
      </div>
      <div className="hdud-auth-logo__ornament" aria-hidden="true">
        <span />
        <i />
        <span />
      </div>
      <div className="hdud-auth-logo__title">{title}</div>
      {subtitle ? <p className="hdud-auth-logo__subtitle">{subtitle}</p> : null}
    </header>
  );
}
