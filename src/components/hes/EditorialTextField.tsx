// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialTextField.tsx

import React, {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

export type EditorialTextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> & {
  label: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
  containerClassName?: string;
};

const EditorialTextField = forwardRef<HTMLInputElement, EditorialTextFieldProps>(
  function EditorialTextField(
    {
      label,
      error,
      hint,
      leadingIcon,
      trailingAction,
      id,
      className = "",
      containerClassName = "",
      disabled,
      required,
      ...inputProps
    },
    ref,
  ) {
    const fieldId =
      id ||
      `hdud-field-${String(inputProps.name || "input")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")}`;
    const descriptionId = `${fieldId}-description`;

    return (
      <div
        className={`hdud-hes-field ${containerClassName}`.trim()}
        data-invalid={error ? "true" : "false"}
        data-disabled={disabled ? "true" : "false"}
      >
        <label className="hdud-hes-field__label" htmlFor={fieldId}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>

        <div className="hdud-hes-field__control">
          {leadingIcon ? (
            <span className="hdud-hes-field__icon" aria-hidden="true">
              {leadingIcon}
            </span>
          ) : null}

          <input
            {...inputProps}
            ref={ref}
            id={fieldId}
            disabled={disabled}
            required={required}
            className={`hdud-hes-field__input ${className}`.trim()}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error || hint ? descriptionId : undefined}
          />

          {trailingAction ? (
            <span className="hdud-hes-field__trailing">{trailingAction}</span>
          ) : null}
        </div>

        {error || hint ? (
          <div
            id={descriptionId}
            className={`hdud-hes-field__message ${
              error ? "hdud-hes-field__message--error" : ""
            }`.trim()}
          >
            {error || hint}
          </div>
        ) : null}
      </div>
    );
  },
);

export default EditorialTextField;
