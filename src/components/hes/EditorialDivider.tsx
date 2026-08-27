// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialDivider.tsx

import React, { type ReactNode } from "react";

type EditorialDividerProps = {
  children?: ReactNode;
  className?: string;
};

export default function EditorialDivider({
  children,
  className = "",
}: EditorialDividerProps) {
  return (
    <div
      className={`hdud-hes-divider ${className}`.trim()}
      role={children ? "separator" : undefined}
      aria-orientation={children ? "horizontal" : undefined}
    >
      <span className="hdud-hes-divider__line" />
      {children ? (
        <span className="hdud-hes-divider__label">{children}</span>
      ) : null}
      <span className="hdud-hes-divider__line" />
    </div>
  );
}
