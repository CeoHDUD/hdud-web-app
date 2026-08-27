import React, { forwardRef } from "react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: React.ReactNode;
  hint?: React.ReactNode;
};

const AuthInput = forwardRef<HTMLInputElement, Props>(function AuthInput(
  { label, icon, hint, id, className = "", ...props },
  ref,
) {
  const inputId = id || `hdud-auth-${props.name || props.type || "field"}`;
  return (
    <label className="hdud-auth-field" htmlFor={inputId}>
      <span className="hdud-auth-field__label">{label}</span>
      <span className="hdud-auth-field__control">
        {icon ? <span className="hdud-auth-field__icon" aria-hidden="true">{icon}</span> : null}
        <input
          {...props}
          ref={ref}
          id={inputId}
          className={`hdud-auth-field__input ${className}`.trim()}
        />
      </span>
      {hint ? <span className="hdud-auth-field__hint">{hint}</span> : null}
    </label>
  );
});

export default AuthInput;
