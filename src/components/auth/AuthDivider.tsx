type Props = { label?: string };

export default function AuthDivider({ label = "ou" }: Props) {
  return (
    <div className="hdud-auth-divider" role="separator" aria-label={label}>
      <span />
      <em>{label}</em>
      <span />
    </div>
  );
}
