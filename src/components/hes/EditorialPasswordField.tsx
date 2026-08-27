// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialPasswordField.tsx

import React, {
  forwardRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import EditorialTextField from "./EditorialTextField";

type EditorialPasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  leadingIcon?: ReactNode;
};

const EditorialPasswordField = forwardRef<
  HTMLInputElement,
  EditorialPasswordFieldProps
>(function EditorialPasswordField(
  { label, error, hint, leadingIcon, ...inputProps },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <EditorialTextField
      {...inputProps}
      ref={ref}
      type={visible ? "text" : "password"}
      label={label}
      error={error}
      hint={hint}
      leadingIcon={leadingIcon}
      trailingAction={
        <button
          type="button"
          className="hdud-hes-field__visibility"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      }
    />
  );
});

export default EditorialPasswordField;
