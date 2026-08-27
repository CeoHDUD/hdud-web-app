type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "text";
  loading?: boolean;
  icon?: React.ReactNode;
};

export default function AuthButton({
  variant = "primary",
  loading = false,
  icon,
  children,
  disabled,
  className = "",
  ...props
}: Props) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`hdud-auth-button hdud-auth-button--${variant} ${className}`.trim()}
    >
      <span>{children}</span>
      {icon && !loading ? <span className="hdud-auth-button__icon" aria-hidden="true">{icon}</span> : null}
    </button>
  );
}
